import { spawnSync } from "node:child_process";
import {
  copyFile,
  mkdir,
  readFile,
  rename,
  stat,
  writeFile,
} from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { performance } from "node:perf_hooks";
import { createHash } from "node:crypto";

const root = process.cwd();
const outDir = path.join(root, "graphify-out");
const graphPath = path.join(outDir, "graph.json");
const configPath = path.join(root, "graphify.config.json");
const tuneScript = path.join(root, "scripts", "graphify-tune.py");
const sanitizeScript = path.join(root, "scripts", "graphify-sanitize.py");
const verifyScript = path.join(root, "scripts", "verify-graphify.mjs");
const planetBuildScript = path.join(
  root,
  "scripts",
  "build-graphify-planet.mjs",
);
const scopeMarker = path.join(outDir, ".adaptive_scope");
const sourcesMarker = path.join(outDir, ".adaptive_sources");
const args = new Set(process.argv.slice(2));
const refresh = args.has("--refresh");
const rebuild = args.has("--rebuild");
const retune = args.has("--retune");
const forceVisuals = args.has("--visuals");
const forceLegacyVisuals = args.has("--legacy-2d");
const reuseLayout = args.has("--reuse-layout");
const skipTune = args.has("--skip-tune");
const skipFull = args.has("--skip-full");
const skipVerify = args.has("--skip-verify");
const skipVisuals = args.has("--skip-visuals");
const skipDiagnostics = args.has("--skip-diagnostics");
const skipGlobal = args.has("--skip-global");
const openBrowser = args.has("--open");
const config = JSON.parse(await readFile(configPath, "utf8"));
const timings = {};

function findGraphify() {
  if (process.env.GRAPHIFY_BIN) return process.env.GRAPHIFY_BIN;
  const candidates = [
    path.join(os.homedir(), ".local", "bin", "graphify.exe"),
    path.join(os.homedir(), ".local", "bin", "graphify"),
  ];
  return candidates.find(existsSync) ?? "graphify";
}

function findPython() {
  const marker = path.join(outDir, ".graphify_python");
  if (existsSync(marker)) {
    return requireText(marker).trim();
  }
  return process.platform === "win32" ? "python" : "python3";
}

function requireText(file) {
  return requireText.cache?.get(file) ?? "";
}
requireText.cache = new Map();
for (const marker of [path.join(outDir, ".graphify_python")]) {
  if (existsSync(marker)) {
    requireText.cache.set(marker, await readFile(marker, "utf8"));
  }
}

const graphify = findGraphify();
const python = findPython();

async function scopeFingerprint() {
  const scope = await readFile(path.join(root, ".graphifyignore"), "utf8");
  return createHash("sha256")
    .update(scope)
    .update(JSON.stringify(config.corpus))
    .digest("hex");
}

async function sourceFingerprint() {
  const result = run(
    "git",
    ["ls-files", "-co", "--exclude-standard", "-z"],
    { capture: true, label: "sourceDiscovery" },
  );
  const codeExtensions = new Set([
    ".c",
    ".cc",
    ".cpp",
    ".cs",
    ".cxx",
    ".f",
    ".f03",
    ".f08",
    ".f90",
    ".f95",
    ".go",
    ".h",
    ".hpp",
    ".java",
    ".js",
    ".json",
    ".jsx",
    ".kt",
    ".kts",
    ".lua",
    ".mjs",
    ".php",
    ".py",
    ".rb",
    ".rs",
    ".scala",
    ".sql",
    ".swift",
    ".toc",
    ".ts",
    ".tsx",
  ]);
  const excluded = config.corpus.fingerprintExcludePrefixes;
  const files = result.stdout
    .split("\0")
    .filter(Boolean)
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => !excluded.some((prefix) => file.startsWith(prefix)))
    .filter((file) => codeExtensions.has(path.extname(file).toLowerCase()))
    .sort();
  const hash = createHash("sha256");
  let included = 0;
  for (const relative of files) {
    const absolute = path.join(root, relative);
    if (!existsSync(absolute)) continue;
    const metadata = await stat(absolute);
    if (!metadata.isFile()) continue;
    hash.update(relative);
    hash.update(String(metadata.size));
    hash.update(String(Math.trunc(metadata.mtimeMs)));
    included += 1;
  }
  return { fingerprint: hash.digest("hex"), files: included };
}

function run(command, commandArgs, options = {}) {
  const started = performance.now();
  const result = spawnSync(command, commandArgs, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, ...options.env },
    stdio: options.capture ? "pipe" : "inherit",
  });
  const elapsed = Math.round(performance.now() - started);
  if (options.label) timings[options.label] = elapsed;
  if (result.error || result.status !== 0) {
    const details = [result.stdout, result.stderr].filter(Boolean).join("\n").trim();
    throw new Error(
      `${command} ${commandArgs.join(" ")} failed (${result.status ?? "spawn"}).${details ? `\n${details}` : ""}`,
    );
  }
  return {
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    elapsed,
  };
}

async function ensureVendor() {
  const vendorDir = path.join(outDir, "vendor");
  const vendorFile = path.join(vendorDir, "vis-network.min.js");
  await mkdir(vendorDir, { recursive: true });
  if (!existsSync(vendorFile) || (await stat(vendorFile)).size < 100_000) {
    console.log("[graphify] downloading the pinned vis-network runtime...");
    const response = await fetch(config.vendor.visNetworkUrl);
    if (!response.ok) {
      throw new Error(`vis-network download failed: HTTP ${response.status}`);
    }
    await writeFile(vendorFile, Buffer.from(await response.arrayBuffer()));
  }
  return vendorFile;
}

async function makeOffline(htmlPath) {
  let html = await readFile(htmlPath, "utf8");
  html = html.replace(
    /<script src="https:\/\/unpkg\.com\/vis-network@9\.1\.6\/standalone\/umd\/vis-network\.min\.js"\s+integrity="[^"]+"\s+crossorigin="anonymous"><\/script>/s,
    '<script src="./vendor/vis-network.min.js"></script>',
  );
  if (html.includes("https://unpkg.com/vis-network")) {
    throw new Error(`failed to vendor vis-network in ${path.basename(htmlPath)}`);
  }
  await writeFile(htmlPath, html);
}

async function optimizeFullLayout(htmlPath) {
  let html = await readFile(htmlPath, "utf8");
  const layoutPath = path.join(outDir, "layout.json");
  const seedLayoutPath = path.join(outDir, "layout-seed.json");
  if (!reuseLayout || !existsSync(layoutPath) || !existsSync(seedLayoutPath)) {
    run(
      python,
      [path.join(root, "scripts", "graphify-layout.py"), graphPath, seedLayoutPath],
      { label: "organicLayout" },
    );
    run(
      process.execPath,
      [
        path.join(root, "scripts", "graphify-force-layout.mjs"),
        graphPath,
        seedLayoutPath,
        layoutPath,
      ],
      { label: "forceAtlasLayout" },
    );
  } else {
    console.log("[graphify] reusing the cached full-graph layout.");
  }
  const layout = JSON.parse(await readFile(layoutPath, "utf8"));
  const layoutScript = `
// Adaptive Pack: a multiscale spring layout is computed during export. The browser
// receives stable coordinates and spends its budget on drawing and interaction.
{
  const layout = ${JSON.stringify(layout.nodes)};
  for (const node of RAW_NODES) {
    const point = layout[node.id];
    if (point) [node.x, node.y] = point;
    node.size = Math.max(6.5, Math.min(24, 6.5 + Math.sqrt(node.degree || 1) * 1.7));
  }
}
const COMMUNITY_LAYOUT = ${JSON.stringify(layout.communities)};
`;
  const insertionPoint = "\n// Build vis datasets";
  checkTransform(
    html.includes(insertionPoint),
    "full graph dataset insertion point was not found",
  );
  html = html.replace(insertionPoint, `${layoutScript}${insertionPoint}`);
  const nodePositionPattern =
    /id:\s*n\.id,\s*label:\s*n\.label,\s*color:\s*n\.color,\s*size:\s*n\.size,\s*font:\s*n\.font,\s*title:\s*n\.title,/;
  checkTransform(
    nodePositionPattern.test(html),
    "full graph node dataset mapping was not found",
  );
  html = html.replace(
    nodePositionPattern,
    "id: n.id, label: n.label, color: n.color, size: n.size,\n  x: n.x, y: n.y,\n  font: n.font, title: n.title,",
  );
  const edgeDatasetMarker =
    "const edgesDS = new vis.DataSet(RAW_EDGES.map((e, i) => ({";
  checkTransform(
    html.includes(edgeDatasetMarker),
    "full graph edge dataset marker was not found",
  );
  html = html.replace(
    edgeDatasetMarker,
    `const NODE_META = new Map(RAW_NODES.map(node => [node.id, node]));
function edgeAppearance(edge) {
  const source = NODE_META.get(edge.from);
  const target = NODE_META.get(edge.to);
  const internal = source && target && source.community === target.community;
  const hex = internal ? source.color.background : '#77809d';
  const alpha = internal ? 0.13 : 0.045;
  const value = hex.replace('#', '');
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return {
    width: internal ? 0.42 : 0.28,
    color: {
      color: \`rgba(\${red},\${green},\${blue},\${alpha})\`,
      highlight: '#f2c94c',
      hover: '#b7c4ff',
    },
  };
}

const edgesDS = new vis.DataSet(RAW_EDGES.map((e, i) => ({`,
  );
  const edgeStylePattern = /\s+width:\s*e\.width,\s+color:\s*e\.color,/;
  checkTransform(
    edgeStylePattern.test(html),
    "full graph per-edge style block was not found",
  );
  html = html.replace(
    edgeStylePattern,
    "\n  ...edgeAppearance(e),",
  );
  const physicsPattern =
    /physics:\s*\{\s*enabled:\s*true,[\s\S]*?stabilization:\s*\{\s*iterations:\s*200,\s*fit:\s*true\s*\},\s*\},\s*interaction:/;
  checkTransform(physicsPattern.test(html), "full graph physics block was not found");
  html = html.replace(
    physicsPattern,
    "physics: { enabled: false },\n  interaction:",
  );
  html = html.replace(
    "edges: { smooth: { type: 'continuous', roundness: 0.2 }, selectionWidth: 3 },",
    `edges: {
    smooth: false,
    width: 0.45,
    selectionWidth: 2.5,
    hoverWidth: 1.5,
    color: { inherit: false, color: 'rgba(122,132,168,0.24)', highlight: '#f2c94c', hover: '#b7c4ff' },
  },`,
  );
  html = html.replace(
    "arrows: { to: { enabled: true, scaleFactor: 0.5 } },",
    "arrows: { to: { enabled: false } },",
  );

  const styleAddition = `
  #graph::after { content: ''; position: absolute; inset: 0; pointer-events: none; box-shadow: inset -30px 0 80px rgba(0,0,0,.12); }
  #graph-toolbar { position: absolute; z-index: 5; top: 12px; left: 12px; display: flex; gap: 4px; padding: 4px; background: rgba(20,20,38,.9); border: 1px solid #343454; border-radius: 6px; backdrop-filter: blur(8px); }
  #graph-toolbar button { min-width: 34px; height: 30px; padding: 0 9px; border: 0; border-radius: 4px; background: transparent; color: #aaaabd; cursor: pointer; font: 600 11px "Segoe UI",sans-serif; }
  #graph-toolbar button:hover { background: #292943; color: #fff; }
  #graph-toolbar button[aria-pressed="true"] { background: #4e79a7; color: #fff; }
  #sidebar { width: 320px; }
  #stats { color: #85869c; }
`;
  html = html.replace("</style>", `${styleAddition}</style>`);
  html = html.replace(
    '<div id="graph"></div>',
    `<div id="graph-toolbar" aria-label="Controles do grafo">
  <button id="fit-graph" title="Enquadrar grafo">Ajustar</button>
  <button id="toggle-edges" aria-pressed="true" title="Mostrar ou ocultar arestas">Arestas</button>
  <button id="toggle-labels" aria-pressed="false" title="Mostrar nós importantes">Rótulos</button>
  <button id="reset-focus" title="Limpar foco de vizinhança">Limpar</button>
</div><div id="graph"></div>`,
  );

  const runtimeEnhancements = `

// Dense mode: soft community halos preserve the clustered "knowledge map"
// appearance without adding hundreds of DOM elements.
network.on('beforeDrawing', ctx => {
  const scale = network.getScale();
  ctx.save();
  for (const community of Object.values(COMMUNITY_LAYOUT)) {
    if (community.count < 4) continue;
    const radius = community.radius * 1.35;
    ctx.beginPath();
    ctx.arc(community.x, community.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = scale < 0.35 ? 'rgba(103,111,175,0.035)' : 'rgba(103,111,175,0.018)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(130,139,205,0.07)';
    ctx.lineWidth = Math.max(0.35, 0.7 / scale);
    ctx.stroke();
  }
  ctx.restore();
});

const importantNodes = RAW_NODES
  .slice()
  .sort((a, b) => (b.degree || 0) - (a.degree || 0))
  .slice(0, 420);
let labelsVisible = false;
let edgesVisible = true;
let focusedNodes = new Set();

function applyLabels() {
  nodesDS.update(importantNodes.map(node => ({
    id: node.id,
    font: labelsVisible
      ? { size: 11, color: '#e8e8f2', strokeWidth: 3, strokeColor: '#0f0f1a' }
      : { size: 0, color: '#ffffff' },
  })));
}

function clearGraphFocus() {
  if (focusedNodes.size) {
    nodesDS.update([...focusedNodes].map(id => ({ id, opacity: 1 })));
    focusedNodes.clear();
  }
  edgesDS.update(RAW_EDGES.map((_, id) => ({ id, hidden: !edgesVisible, opacity: 1 })));
  network.unselectAll();
}

function focusNeighborhood(nodeId) {
  clearGraphFocus();
  const visible = new Set([nodeId, ...network.getConnectedNodes(nodeId)]);
  const dimmed = RAW_NODES.filter(node => !visible.has(node.id)).map(node => node.id);
  focusedNodes = new Set(dimmed);
  nodesDS.update(dimmed.map(id => ({ id, opacity: 0.12 })));
  edgesDS.update(RAW_EDGES.map((edge, id) => ({
    id,
    hidden: !edgesVisible || !(visible.has(edge.from) && visible.has(edge.to)),
  })));
}

network.on('doubleClick', params => {
  if (params.nodes.length) focusNeighborhood(params.nodes[0]);
});
document.getElementById('fit-graph').addEventListener('click', () => network.fit({ animation: { duration: 450 } }));
document.getElementById('toggle-edges').addEventListener('click', event => {
  edgesVisible = !edgesVisible;
  event.currentTarget.setAttribute('aria-pressed', String(edgesVisible));
  edgesDS.update(RAW_EDGES.map((_, id) => ({ id, hidden: !edgesVisible })));
});
document.getElementById('toggle-labels').addEventListener('click', event => {
  labelsVisible = !labelsVisible;
  event.currentTarget.setAttribute('aria-pressed', String(labelsVisible));
  applyLabels();
});
document.getElementById('reset-focus').addEventListener('click', clearGraphFocus);
`;
  const documentScriptEnd = /\n<\/script>\s*<\/body>/;
  checkTransform(
    documentScriptEnd.test(html),
    "full graph document script end was not found",
  );
  html = html.replace(
    documentScriptEnd,
    `${runtimeEnhancements}\n</script>\n</body>`,
  );
  await writeFile(htmlPath, html);

  const mapLayoutPath = path.join(outDir, "layout-map.json");
  run(
    process.execPath,
    [
      path.join(root, "scripts", "graphify-force-layout.mjs"),
      graphPath,
      seedLayoutPath,
      mapLayoutPath,
      String(config.visualization.mapNodeLimit),
      "seed-only",
    ],
    { label: "mapForceAtlasLayout" },
  );
  const mapLayout = JSON.parse(await readFile(mapLayoutPath, "utf8"));
  const mapNodeIds = new Set(mapLayout.selectedNodes);
  const mapEdgeCount = JSON.parse(await readFile(graphPath, "utf8")).links.filter(
    (edge) => mapNodeIds.has(String(edge.source)) && mapNodeIds.has(String(edge.target)),
  ).length;
  const mapCommunities = Object.keys(mapLayout.communities).length;
  const mapScript = `
// Adaptive map: preserve the most connected communities at readable density.
{
  const selected = new Set(${JSON.stringify(mapLayout.selectedNodes)});
  const positions = ${JSON.stringify(mapLayout.nodes)};
  for (let index = RAW_NODES.length - 1; index >= 0; index--) {
    if (!selected.has(String(RAW_NODES[index].id))) RAW_NODES.splice(index, 1);
  }
  for (let index = RAW_EDGES.length - 1; index >= 0; index--) {
    const edge = RAW_EDGES[index];
    if (!selected.has(String(edge.from)) || !selected.has(String(edge.to))) {
      RAW_EDGES.splice(index, 1);
    }
  }
  const communities = new Set(RAW_NODES.map(node => String(node.community)));
  for (let index = LEGEND.length - 1; index >= 0; index--) {
    if (!communities.has(String(LEGEND[index].cid))) LEGEND.splice(index, 1);
  }
  for (const key of Object.keys(COMMUNITY_LAYOUT)) {
    if (!communities.has(String(key))) delete COMMUNITY_LAYOUT[key];
  }
  Object.assign(COMMUNITY_LAYOUT, ${JSON.stringify(mapLayout.communities)});
  for (const node of RAW_NODES) {
    const point = positions[node.id];
    if (point) [node.x, node.y] = point;
  }
}
`;
  let mapHtml = html.replace(insertionPoint, `${mapScript}${insertionPoint}`);
  mapHtml = mapHtml.replace(
    /<div id="stats">.*?<\/div>/,
    `<div id="stats">${mapLayout.selectedNodes.length} nodes &middot; ${mapEdgeCount} edges &middot; ${mapCommunities} communities</div>`,
  );
  mapHtml = mapHtml.replace("<title>graphify", "<title>graphify map");
  await writeFile(path.join(outDir, "graph-map.html"), mapHtml);
}

function checkTransform(condition, message) {
  if (!condition) throw new Error(message);
}

async function writeHub() {
  const graph = JSON.parse(await readFile(graphPath, "utf8"));
  const nodeCount = graph.nodes?.length ?? 0;
  const edgeCount = graph.links?.length ?? graph.edges?.length ?? 0;
  const labels = JSON.parse(
    await readFile(path.join(outDir, ".graphify_labels.json"), "utf8"),
  );
  const communityCount = Object.keys(labels).length;
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Apexy Graphify</title>
<style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#0f0f1a;color:#e8e8ef;font-family:Segoe UI,system-ui,sans-serif}
body{display:grid;grid-template-rows:48px 1fr}
header{display:flex;align-items:center;gap:14px;padding:0 14px;background:#151527;border-bottom:1px solid #2a2a4e}
.brand{font-weight:700;font-size:14px;white-space:nowrap}.stats{font-size:12px;color:#8f90a6;white-space:nowrap}
.modes{display:flex;margin-left:auto;border:1px solid #343454;border-radius:6px;overflow:hidden}
button{height:30px;padding:0 13px;border:0;border-right:1px solid #343454;background:#19192d;color:#a9a9bc;cursor:pointer;font:600 12px Segoe UI,system-ui,sans-serif}
button:last-child{border-right:0}button:hover{color:#fff;background:#23233d}button[aria-selected="true"]{background:#4e79a7;color:#fff}
iframe{width:100%;height:100%;border:0;background:#0f0f1a}
@media(max-width:720px){.stats{display:none}.brand{font-size:13px}header{gap:8px;padding:0 8px}button{padding:0 9px}}
</style>
</head>
<body>
<header>
  <div class="brand">Apexy Graphify</div>
  <div class="stats">${nodeCount.toLocaleString("pt-BR")} nos · ${edgeCount.toLocaleString("pt-BR")} arestas · ${communityCount.toLocaleString("pt-BR")} comunidades</div>
  <div class="modes" role="tablist" aria-label="Nivel do grafo">
    <button id="map-tab" role="tab" aria-selected="true" title="Mapa estrutural detalhado">Mapa</button>
    <button id="communities-tab" role="tab" aria-selected="false" title="Visao rapida por comunidades">Comunidades</button>
    <button id="full-tab" role="tab" aria-selected="false" title="Todos os nos e arestas">Completo</button>
  </div>
</header>
<iframe id="graph-frame" title="Grafo interativo Apexy" src="./graph-map.html"></iframe>
<script>
const frame=document.getElementById("graph-frame");
const tabs={map:document.getElementById("map-tab"),communities:document.getElementById("communities-tab"),full:document.getElementById("full-tab")};
function select(mode){
  const full=mode==="full";
  const communities=mode==="communities";
  tabs.map.setAttribute("aria-selected",String(!full&&!communities));
  tabs.communities.setAttribute("aria-selected",String(communities));
  tabs.full.setAttribute("aria-selected",String(full));
  frame.src=full?"./graph-full.html":communities?"./graph.html":"./graph-map.html";
  history.replaceState(null,"","#"+mode);
}
tabs.map.addEventListener("click",()=>select("map"));
tabs.communities.addEventListener("click",()=>select("communities"));
tabs.full.addEventListener("click",()=>select("full"));
if(location.hash==="#full")select("full");else if(location.hash==="#communities")select("communities");
</script>
</body>
</html>`;
  await writeFile(path.join(outDir, "index.html"), html);
}

async function exportVisualizations() {
  const aggregateLimit = String(config.visualization.aggregateNodeLimit);
  run(
    graphify,
    ["export", "html", "--graph", graphPath, "--node-limit", aggregateLimit],
    { label: "aggregateExport" },
  );
  await makeOffline(path.join(outDir, "graph.html"));
  await copyFile(
    path.join(outDir, "graph.html"),
    path.join(outDir, "graph-communities.html"),
  );

  if (!skipFull) {
    const fullLimit = String(config.visualization.fullNodeLimit);
    run(
      graphify,
      ["export", "html", "--graph", graphPath, "--node-limit", fullLimit],
      { label: "fullExport" },
    );
    await makeOffline(path.join(outDir, "graph.html"));
    await optimizeFullLayout(path.join(outDir, "graph.html"));
    await rename(path.join(outDir, "graph.html"), path.join(outDir, "graph-full.html"));
    await copyFile(
      path.join(outDir, "graph-communities.html"),
      path.join(outDir, "graph.html"),
    );
  }
  await writeHub();
}

async function main() {
  if (!existsSync(graphPath)) {
    throw new Error("graphify-out/graph.json is missing; run /graphify first.");
  }
  await mkdir(outDir, { recursive: true });
  await ensureVendor();

  const fingerprint = await scopeFingerprint();
  const savedFingerprint = existsSync(scopeMarker)
    ? (await readFile(scopeMarker, "utf8")).trim()
    : "";
  const sources = await sourceFingerprint();
  const savedSources = existsSync(sourcesMarker)
    ? (await readFile(sourcesMarker, "utf8")).trim()
    : "";
  let graphChanged = false;

  if (refresh) {
    if (rebuild || fingerprint !== savedFingerprint) {
      console.log("[graphify] corpus scope changed; running a clean code-first rebuild...");
      run(
        graphify,
        ["extract", root, "--code-only", "--force", "--out", root],
        { label: "fullRebuild" },
      );
      graphChanged = true;
    } else if (sources.fingerprint !== savedSources) {
      console.log(
        `[graphify] source fingerprint changed across ${sources.files} files; running incremental refresh...`,
      );
      run(graphify, ["update", root], { label: "incrementalUpdate" });
      graphChanged = true;
    } else {
      console.log(
        `[graphify] ${sources.files} source files unchanged; extraction skipped.`,
      );
    }
  }

  run(
    python,
    [
      sanitizeScript,
      "--graph",
      graphPath,
      "--report",
      path.join(outDir, "sanitization.json"),
    ],
    { label: "sanitization" },
  );
  const sanitization = JSON.parse(
    await readFile(path.join(outDir, "sanitization.json"), "utf8"),
  );
  if (sanitization.removedCount > 0) graphChanged = true;

  let tuning = null;
  if (!skipTune && (!refresh || graphChanged || retune)) {
    console.log("[graphify] evaluating adaptive community resolutions...");
    const result = run(
      python,
      [tuneScript, "--graph", graphPath, "--config", configPath],
      { capture: true, label: "adaptiveTune" },
    );
    tuning = JSON.parse(result.stdout);
    const selected = tuning.selected;
    console.log(
      `[graphify] resolution ${selected.resolution} selected: ${selected.communities} candidate communities (score ${selected.score}).`,
    );
    run(
      graphify,
      [
        "cluster-only",
        root,
        "--graph",
        graphPath,
        `--resolution=${selected.resolution}`,
      ],
      { label: "cluster" },
    );
  }

  const requiredVisuals = [
    "index.html",
    "graph-planet.html",
    "planet-data.js",
    "vendor/graphify-planet.min.js",
  ].every(
    (file) => existsSync(path.join(outDir, file)),
  );
  const shouldRegenerate =
    !skipVisuals && (!refresh || graphChanged || retune || forceVisuals || !requiredVisuals);
  if (shouldRegenerate) {
    if (forceLegacyVisuals) {
      console.log("[graphify] regenerating the legacy 2D visualizations...");
      await exportVisualizations();
    }
    console.log("[graphify] building the GPU Knowledge Planet...");
    run("node", [planetBuildScript], { label: "planetBuild" });
  } else if (skipVisuals) {
    console.log("[graphify] visualization export skipped by --skip-visuals.");
  } else {
    console.log("[graphify] graph unchanged; visualization export skipped.");
  }

  const diagnostic = skipDiagnostics
    ? { stdout: "{}" }
    : run(
        graphify,
        ["diagnose", "multigraph", "--graph", graphPath, "--json"],
        { capture: true, label: "diagnostic" },
      );
  const benchmark = skipDiagnostics
    ? { stdout: "skipped" }
    : run(graphify, ["benchmark", graphPath], {
        capture: true,
        label: "benchmark",
      });
  if (!skipGlobal && (graphChanged || retune)) {
    try {
      run(graphify, ["global", "add", graphPath, "--as", "apexy"], {
        label: "globalGraph",
      });
    } catch (error) {
      console.warn(`[graphify] global add skipped: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  let previousTuning = null;
  const optimizationReport = path.join(outDir, "optimization-report.json");
  if (!tuning && existsSync(optimizationReport)) {
    try {
      previousTuning = JSON.parse(
        await readFile(optimizationReport, "utf8"),
      ).tuning;
    } catch {
      previousTuning = null;
    }
  }
  const metadata = {
    generatedAt: new Date().toISOString(),
    refresh,
    graphChanged,
    sourceFiles: sources.files,
    tuning: tuning ?? previousTuning,
    timingsMs: timings,
    diagnostic: JSON.parse(diagnostic.stdout),
    benchmark: benchmark.stdout.trim(),
  };
  await writeFile(
    optimizationReport,
    JSON.stringify(metadata, null, 2),
  );

  if (!skipVerify) {
    run("node", [verifyScript], { label: "verification" });
  }
  if (refresh) {
    await writeFile(scopeMarker, `${fingerprint}\n`);
    await writeFile(sourcesMarker, `${sources.fingerprint}\n`);
  }
  if (openBrowser) {
    run("cmd.exe", ["/c", "start", "", path.join(outDir, "index.html")]);
  }
  console.log("[graphify] adaptive optimization complete.");
}

main().catch((error) => {
  console.error(`[graphify] ${error.message}`);
  process.exit(1);
});
