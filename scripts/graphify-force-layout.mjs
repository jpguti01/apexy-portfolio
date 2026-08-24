import { readFile, writeFile } from "node:fs/promises";
import Graph from "graphology";
import forceAtlas2 from "graphology-layout-forceatlas2";
import noverlap from "graphology-layout-noverlap";

const [graphPath, seedPath, outputPath, rawNodeLimit, layoutMode] =
  process.argv.slice(2);
if (!graphPath || !seedPath || !outputPath) {
  throw new Error("usage: graphify-force-layout.mjs <graph.json> <seed.json> <output.json>");
}

const payload = JSON.parse(await readFile(graphPath, "utf8"));
const seed = JSON.parse(await readFile(seedPath, "utf8"));
const graph = new Graph({ type: "undirected", multi: false, allowSelfLoops: false });
const nodes = payload.nodes ?? [];
const links = payload.links ?? payload.edges ?? [];
const nodeLimit = Number(rawNodeLimit || 0);

const communityByNode = new Map(
  nodes.map((node) => [String(node.id), String(node.community ?? "unknown")]),
);
const communityStats = new Map();
for (const node of nodes) {
  const community = String(node.community ?? "unknown");
  const stats = communityStats.get(community) ?? { nodes: 0, bridges: 0 };
  stats.nodes += 1;
  communityStats.set(community, stats);
}
for (const edge of links) {
  const sourceCommunity = communityByNode.get(String(edge.source ?? edge.from ?? ""));
  const targetCommunity = communityByNode.get(String(edge.target ?? edge.to ?? ""));
  if (sourceCommunity && targetCommunity && sourceCommunity !== targetCommunity) {
    communityStats.get(sourceCommunity).bridges += 1;
    communityStats.get(targetCommunity).bridges += 1;
  }
}

let selectedCommunities = new Set(communityStats.keys());
if (nodeLimit > 0 && nodes.length > nodeLimit) {
  selectedCommunities = new Set();
  let selectedCount = 0;
  const ranked = [...communityStats.entries()].sort(
    (a, b) =>
      b[1].bridges - a[1].bridges ||
      b[1].nodes - a[1].nodes ||
      a[0].localeCompare(b[0], undefined, { numeric: true }),
  );
  for (const [community, stats] of ranked) {
    if (selectedCount && selectedCount + stats.nodes > nodeLimit) continue;
    selectedCommunities.add(community);
    selectedCount += stats.nodes;
    if (selectedCount >= nodeLimit * 0.96) break;
  }
}

const selectedNodes = nodes.filter((node) =>
  selectedCommunities.has(String(node.community ?? "unknown")),
);
const selectedNodeIds = new Set(selectedNodes.map((node) => String(node.id)));

const seedPoints = Object.values(seed.nodes);
const seedSpan = Math.max(
  ...seedPoints.flatMap((point) => point.map(Math.abs)),
  1,
);
for (const node of selectedNodes) {
  const point = seed.nodes[node.id] ?? [0, 0];
  const degree = Number(node.degree ?? 1);
  graph.addNode(String(node.id), {
    x: (point[0] / seedSpan) * 900,
    y: (point[1] / seedSpan) * 900,
    size: Math.max(1, Math.min(5, 1 + Math.sqrt(degree) * 0.28)),
  });
}

for (const edge of links) {
  const source = String(edge.source ?? edge.from ?? "");
  const target = String(edge.target ?? edge.to ?? "");
  if (
    !selectedNodeIds.has(source) ||
    !selectedNodeIds.has(target) ||
    !graph.hasNode(source) ||
    !graph.hasNode(target) ||
    source === target
  ) continue;
  const weight = Math.max(0.25, Number(edge.weight ?? 1));
  if (graph.hasEdge(source, target)) {
    graph.updateEdgeAttribute(source, target, "weight", (current = 1) => current + weight);
  } else {
    graph.addEdge(source, target, { weight });
  }
}

if (layoutMode === "seed-only") {
  const orderedCommunities = [...selectedCommunities].sort(
    (a, b) =>
      communityStats.get(b).bridges - communityStats.get(a).bridges ||
      communityStats.get(b).nodes - communityStats.get(a).nodes ||
      a.localeCompare(b, undefined, { numeric: true }),
  );
  const centers = new Map();
  const columns = Math.ceil(Math.sqrt(orderedCommunities.length * (16 / 9)));
  const rows = Math.ceil(orderedCommunities.length / columns);
  for (const [index, community] of orderedCommunities.entries()) {
    const column = index % columns;
    const row = Math.floor(index / columns);
    centers.set(community, [
      (column - (columns - 1) / 2) * 340 + Math.sin(index * 2.17) * 72,
      (row - (rows - 1) / 2) * 460 + Math.cos(index * 1.73) * 72,
    ]);
  }
  const oldCenters = new Map();
  for (const community of selectedCommunities) oldCenters.set(community, [0, 0, 0]);
  graph.forEachNode((node, attributes) => {
    const community = communityByNode.get(node);
    const center = oldCenters.get(community);
    center[0] += attributes.x;
    center[1] += attributes.y;
    center[2] += 1;
  });
  graph.forEachNode((node, attributes) => {
    const community = communityByNode.get(node);
    const oldCenter = oldCenters.get(community);
    const newCenter = centers.get(community);
    graph.mergeNodeAttributes(node, {
      x:
        newCenter[0] +
        (attributes.x - oldCenter[0] / oldCenter[2]) * 2.8,
      y:
        newCenter[1] +
        (attributes.y - oldCenter[1] / oldCenter[2]) * 2.8,
    });
  });
} else {
  forceAtlas2.assign(graph, {
    iterations: 420,
    settings: {
      adjustSizes: false,
      barnesHutOptimize: true,
      barnesHutTheta: 0.55,
      edgeWeightInfluence: 0.8,
      gravity: 0.55,
      linLogMode: true,
      outboundAttractionDistribution: true,
      scalingRatio: 18,
      slowDown: 6,
      strongGravityMode: false,
    },
  });

  noverlap.assign(graph, {
    maxIterations: 80,
    settings: {
      gridSize: 24,
      margin: 1.5,
      ratio: 1.15,
      speed: 4,
    },
  });
}

const rawPositions = {};
let maxAbs = 1;
graph.forEachNode((node, attributes) => {
  const x = Number.isFinite(attributes.x) ? attributes.x : 0;
  const y = Number.isFinite(attributes.y) ? attributes.y : 0;
  rawPositions[node] = [x, y];
  maxAbs = Math.max(maxAbs, Math.abs(x), Math.abs(y));
});

const scale = 13_500 / maxAbs;
const positions = {};
const communityBuckets = new Map();
for (const node of selectedNodes) {
  const point = rawPositions[String(node.id)];
  const x = Math.round(point[0] * scale * 100) / 100;
  const y = Math.round(point[1] * scale * 100) / 100;
  positions[node.id] = [x, y];
  const community = String(node.community ?? "unknown");
  if (!communityBuckets.has(community)) communityBuckets.set(community, []);
  communityBuckets.get(community).push([x, y]);
}

const communities = {};
for (const [community, points] of communityBuckets) {
  const x = points.reduce((sum, point) => sum + point[0], 0) / points.length;
  const y = points.reduce((sum, point) => sum + point[1], 0) / points.length;
  const distances = points
    .map((point) => Math.hypot(point[0] - x, point[1] - y))
    .sort((a, b) => a - b);
  const radius = distances[Math.floor(distances.length * 0.9)] ?? 30;
  communities[community] = {
    x: Math.round(x * 100) / 100,
    y: Math.round(y * 100) / 100,
    radius: Math.round(Math.max(36, radius + 18) * 100) / 100,
    count: points.length,
  };
}

await writeFile(
  outputPath,
  JSON.stringify(
    {
      algorithm:
        layoutMode === "seed-only"
          ? "community-multiscale"
          : "forceatlas2-barnes-hut",
      nodes: positions,
      communities,
      selectedNodes: [...selectedNodeIds],
    },
    null,
    0,
  ),
);
console.log(
  `ForceAtlas2 layout: ${graph.order} nodes, ${graph.size} structural edges`,
);
