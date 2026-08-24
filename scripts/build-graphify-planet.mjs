import { build } from "esbuild";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "graphify-out");
const graph = JSON.parse(
  await readFile(path.join(outDir, "graph.json"), "utf8"),
);
const labels = JSON.parse(
  await readFile(path.join(outDir, ".graphify_labels.json"), "utf8"),
);
const config = JSON.parse(
  await readFile(path.join(root, "graphify.config.json"), "utf8"),
);
const sourceNodes = graph.nodes ?? [];
const sourceEdges = graph.links ?? graph.edges ?? [];
const indexById = new Map(
  sourceNodes.map((node, index) => [String(node.id), index]),
);
const degrees = new Uint32Array(sourceNodes.length);
const edges = [];

for (const edge of sourceEdges) {
  const source = indexById.get(String(edge.source ?? edge.from ?? ""));
  const target = indexById.get(String(edge.target ?? edge.to ?? ""));
  if (source === undefined || target === undefined || source === target) continue;
  degrees[source] += 1;
  degrees[target] += 1;
  edges.push([
    source,
    target,
    String(edge.relation ?? edge.title ?? "related"),
  ]);
}

const nodes = sourceNodes.map((node, index) => ({
  id: String(node.id),
  label: String(node.label ?? node.id),
  community: String(node.community ?? "unknown"),
  communityName: String(
    node.community_name ??
      labels[String(node.community)] ??
      `Community ${node.community ?? "unknown"}`,
  ),
  source: String(node.source_file ?? ""),
  location: String(node.source_location ?? ""),
  type: String(node.file_type ?? "unknown"),
  degree: degrees[index],
}));

const communityStats = new Map();
for (let index = 0; index < nodes.length; index += 1) {
  const node = nodes[index];
  if (!communityStats.has(node.community)) {
    communityStats.set(node.community, {
      id: node.community,
      label: labels[node.community] ?? node.communityName,
      nodes: [],
      edges: 0,
      bridges: 0,
    });
  }
  communityStats.get(node.community).nodes.push(index);
}

const communityPairs = new Map();
for (const [source, target] of edges) {
  const sourceCommunity = nodes[source].community;
  const targetCommunity = nodes[target].community;
  communityStats.get(sourceCommunity).edges += 1;
  if (sourceCommunity !== targetCommunity) {
    communityStats.get(sourceCommunity).bridges += 1;
    communityStats.get(targetCommunity).bridges += 1;
    const pair = [sourceCommunity, targetCommunity].sort();
    const key = pair.join("\u0000");
    communityPairs.set(key, (communityPairs.get(key) ?? 0) + 1);
  }
}

const communities = [...communityStats.values()]
  .sort(
    (a, b) =>
      b.nodes.length - a.nodes.length ||
      b.bridges - a.bridges ||
      a.id.localeCompare(b.id, undefined, { numeric: true }),
  )
  .map((community) => ({
    id: community.id,
    label: community.label,
    nodes: community.nodes,
    size: community.nodes.length,
    edges: community.edges,
    bridges: community.bridges,
  }));
const communityIndex = new Map(
  communities.map((community, index) => [community.id, index]),
);
const communityEdges = [...communityPairs.entries()].map(([key, weight]) => {
  const [source, target] = key.split("\u0000");
  return [communityIndex.get(source), communityIndex.get(target), weight];
});

const atlasLimit = config.visualization.planetAtlasNodeLimit ?? 5000;
const atlasCommunities = new Set();
let atlasCount = 0;
for (const community of [...communities].sort(
  (a, b) =>
    b.bridges - a.bridges ||
    b.size - a.size ||
    a.id.localeCompare(b.id, undefined, { numeric: true }),
)) {
  if (atlasCount && atlasCount + community.size > atlasLimit) continue;
  atlasCommunities.add(community.id);
  atlasCount += community.size;
  if (atlasCount >= atlasLimit * 0.96) break;
}
const payload = {
  version: 1,
  generatedAt: new Date().toISOString(),
  nodes,
  edges,
  communities,
  communityEdges,
  atlas: nodes
    .map((node, index) =>
      atlasCommunities.has(node.community) ? index : -1,
    )
    .filter((index) => index >= 0),
};

await mkdir(path.join(outDir, "vendor"), { recursive: true });
await writeFile(
  path.join(outDir, "planet-data.js"),
  `window.GRAPHIFY_PLANET_DATA=${JSON.stringify(payload)};`,
);
await build({
  entryPoints: [path.join(root, "scripts", "graphify-planet-entry.js")],
  outfile: path.join(outDir, "vendor", "graphify-planet.min.js"),
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  target: ["chrome100", "edge100", "firefox100", "safari15"],
  legalComments: "none",
});

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="dark">
<title>Apexy Knowledge Planet</title>
<style>
:root{color-scheme:dark;--bg:#090a13;--panel:#141523;--panel-2:#10111d;--line:#2b2e45;--text:#f2f3f7;--muted:#9296aa;--accent:#64d8cb;--gold:#f1c75b}
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:var(--bg);color:var(--text);font-family:Inter,"Segoe UI",system-ui,sans-serif;letter-spacing:0}
button,input{font:inherit}button{color:inherit}.app{height:100%;display:grid;grid-template-rows:52px 1fr}.topbar{display:flex;align-items:center;gap:14px;padding:0 14px;border-bottom:1px solid var(--line);background:#11121e;z-index:20}
.brand{display:flex;align-items:center;gap:10px;min-width:0}.brand-mark{width:9px;height:9px;border-radius:50%;background:var(--accent);box-shadow:0 0 14px rgba(100,216,203,.7)}.brand strong{font-size:14px;white-space:nowrap}.brand span{font-size:12px;color:var(--muted);white-space:nowrap}
.mode-tabs{display:flex;margin-left:auto;border:1px solid #353951;border-radius:6px;overflow:hidden}.mode-tabs button{height:31px;padding:0 12px;border:0;border-right:1px solid #353951;background:#181a2a;color:#a9adbf;font-size:11px;font-weight:700;cursor:pointer}.mode-tabs button:last-child{border-right:0}.mode-tabs button:hover{background:#24273a;color:#fff}.mode-tabs button[aria-selected=true]{background:#315b67;color:#fff}
.workspace{min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 328px}.stage{position:relative;min-width:0;overflow:hidden;background:var(--bg)}#planet{position:absolute;inset:0;width:100%;height:100%;display:block;outline:0}
.stage-tools{position:absolute;left:14px;top:14px;display:flex;gap:5px;padding:4px;border:1px solid #34384f;border-radius:6px;background:rgba(17,18,30,.9);z-index:5}.stage-tools button{height:30px;min-width:32px;padding:0 9px;border:0;border-radius:4px;background:transparent;color:#aeb2c4;font-size:11px;font-weight:700;cursor:pointer}.stage-tools button:hover{background:#292c40;color:#fff}.stage-tools button[aria-pressed=true]{background:#315b67;color:#fff}
.tooltip{position:absolute;z-index:8;display:none;max-width:260px;padding:8px 10px;border:1px solid #3a3e58;border-radius:5px;background:#141523;color:#fff;font-size:12px;line-height:1.35;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,.35)}.tooltip small{display:block;color:#9da2b7;margin-top:3px}
.status{position:absolute;left:16px;bottom:14px;display:flex;gap:8px;align-items:center;color:#7f8499;font-size:10px}.status b{color:#b7bbca;font-weight:600}.status-dot{width:6px;height:6px;border-radius:50%;background:#64d8cb}
.sidebar{min-width:0;border-left:1px solid var(--line);background:var(--panel);display:grid;grid-template-rows:auto minmax(170px,auto) 1fr auto;overflow:hidden}.search-wrap{padding:12px;border-bottom:1px solid var(--line);position:relative}.search{width:100%;height:34px;padding:0 11px;border:1px solid #3a3e58;border-radius:5px;background:#0c0d17;color:#fff;outline:0}.search:focus{border-color:#64d8cb}.search-results{position:absolute;z-index:30;left:12px;right:12px;top:50px;display:none;max-height:260px;overflow:auto;border:1px solid #3a3e58;background:#151625;box-shadow:0 14px 32px rgba(0,0,0,.45)}.search-result{display:block;width:100%;padding:8px 10px;border:0;border-bottom:1px solid #292c40;background:transparent;text-align:left;cursor:pointer}.search-result:hover{background:#25283b}.search-result b{display:block;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.search-result small{display:block;margin-top:2px;color:#9296aa;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.info{padding:15px;border-bottom:1px solid var(--line);min-height:170px;overflow:auto}.eyebrow{font-size:10px;font-weight:800;color:#858aa0;text-transform:uppercase}.info h2{margin:8px 0 9px;font-size:16px;line-height:1.2;overflow-wrap:anywhere}.empty{margin-top:10px;color:#656a80;font-size:12px;font-style:italic}.fields{display:grid;gap:5px;font-size:11px;color:#aeb2c3}.fields b{color:#e5e6ed}.neighbors{display:flex;flex-wrap:wrap;gap:4px;margin-top:10px}.neighbor{max-width:100%;padding:4px 7px;border:1px solid #34384e;border-radius:4px;background:#1b1d2d;color:#c8cad5;font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}.neighbor:hover{border-color:#64d8cb;color:#fff}
.communities{min-height:0;overflow:auto;padding:13px}.community-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.community-head strong{font-size:11px;text-transform:uppercase;color:#9296aa}.community-head span{font-size:10px;color:#61667a}.community-item{display:grid;grid-template-columns:9px minmax(0,1fr) auto;align-items:center;gap:8px;width:100%;padding:5px 4px;border:0;border-radius:4px;background:transparent;color:#c8cad6;text-align:left;cursor:pointer}.community-item:hover{background:#222538;color:#fff}.community-swatch{width:9px;height:9px;border-radius:50%}.community-label{font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.community-count{font-size:10px;color:#686d81}
.sidebar-foot{padding:9px 13px;border-top:1px solid var(--line);display:flex;justify-content:space-between;color:#686d81;font-size:10px}.fallback{color:#8d92a5;text-decoration:none}.fallback:hover{color:#fff}
@media(max-width:800px){.app{grid-template-rows:46px 1fr}.brand span{display:none}.topbar{padding:0 8px;gap:7px}.mode-tabs button{padding:0 8px}.workspace{display:block;position:relative}.stage{height:100%}.sidebar{position:absolute;z-index:25;left:8px;right:8px;bottom:8px;height:min(42vh,360px);border:1px solid var(--line);border-radius:6px;grid-template-rows:auto minmax(120px,auto) 1fr auto;box-shadow:0 16px 42px rgba(0,0,0,.55)}.sidebar[data-collapsed=true]{height:58px}.sidebar[data-collapsed=true] .info,.sidebar[data-collapsed=true] .communities,.sidebar[data-collapsed=true] .sidebar-foot{display:none}.stage-tools{top:10px;left:10px}.status{bottom:74px}.search-wrap{padding:10px}.search-results{left:10px;right:10px;top:46px}}
</style>
</head>
<body>
<main class="app">
  <header class="topbar">
    <div class="brand"><i class="brand-mark"></i><strong>Apexy Knowledge Planet</strong><span id="global-stats"></span></div>
    <div class="mode-tabs" role="tablist" aria-label="Densidade do grafo">
      <button data-mode="atlas" role="tab" aria-selected="true">Atlas</button>
      <button data-mode="full" role="tab" aria-selected="false">Completo</button>
      <button data-mode="communities" role="tab" aria-selected="false">Comunidades</button>
    </div>
  </header>
  <div class="workspace">
    <section class="stage">
      <canvas id="planet" aria-label="Grafo tridimensional interativo" tabindex="0"></canvas>
      <div class="stage-tools">
        <button id="reset-camera" title="Reenquadrar planeta">Ajustar</button>
        <button id="toggle-rotate" aria-pressed="true" title="Ativar rotação automática">Rotação</button>
        <button id="toggle-edges" aria-pressed="true" title="Mostrar ligações">Ligações</button>
        <button id="fullscreen" title="Tela cheia">Tela cheia</button>
      </div>
      <div id="tooltip" class="tooltip"></div>
      <div class="status"><i class="status-dot"></i><b id="render-status">GPU pronta</b><span id="view-stats"></span></div>
    </section>
    <aside class="sidebar" id="sidebar">
      <div class="search-wrap">
        <input id="search" class="search" type="search" placeholder="Buscar nós, arquivos e funções..." autocomplete="off">
        <div id="search-results" class="search-results"></div>
      </div>
      <section class="info">
        <div class="eyebrow">Node info</div>
        <div id="info-content" class="empty">Selecione qualquer ponto do planeta.</div>
      </section>
      <section class="communities">
        <div class="community-head"><strong>Comunidades</strong><span id="community-total"></span></div>
        <div id="community-list"></div>
      </section>
      <footer class="sidebar-foot"><span id="mode-summary"></span><a class="fallback" href="./graph-map.html">Visualização 2D</a></footer>
    </aside>
  </div>
</main>
<script src="./planet-data.js"></script>
<script src="./vendor/graphify-planet.min.js"></script>
</body>
</html>`;

await writeFile(path.join(outDir, "graph-planet.html"), html);
await copyFile(
  path.join(outDir, "graph-planet.html"),
  path.join(outDir, "index.html"),
);
console.log(
  `Knowledge Planet: ${nodes.length} nodes, ${edges.length} edges, ${communities.length} communities`,
);
