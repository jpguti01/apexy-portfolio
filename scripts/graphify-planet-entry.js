import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const data = window.GRAPHIFY_PLANET_DATA;
if (!data) throw new Error("Graphify planet data was not loaded.");
const mobileQuery = window.matchMedia("(max-width: 800px)");
const sidebar = document.getElementById("sidebar");
if (mobileQuery.matches) sidebar.dataset.collapsed = "true";

const palette = [
  "#59a5d8", "#f28e2b", "#e15759", "#76b7b2", "#59a14f",
  "#edc948", "#b07aa1", "#ff9da7", "#9c755f", "#bab0ab",
  "#64d8cb", "#8f85ff",
];
const colorCache = new Map();
const communityRank = new Map(
  data.communities.map((community, index) => [community.id, index]),
);
const nodeIndexById = new Map(
  data.nodes.map((node, index) => [node.id, index]),
);
const neighbors = Array.from({ length: data.nodes.length }, () => []);
for (const [source, target, relation] of data.edges) {
  neighbors[source].push([target, relation]);
  neighbors[target].push([source, relation]);
}

function hash(value) {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function communityColor(id) {
  if (!colorCache.has(id)) {
    const base = new THREE.Color(palette[hash(id) % palette.length]);
    colorCache.set(id, base);
  }
  return colorCache.get(id);
}

function createPlanetPositions() {
  const positions = Array(data.nodes.length);
  const centers = Array(data.communities.length);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const planetRadius = 100;

  for (let rank = 0; rank < data.communities.length; rank += 1) {
    const y = 1 - (2 * (rank + 0.5)) / data.communities.length;
    const radial = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = rank * goldenAngle;
    const normal = new THREE.Vector3(
      Math.cos(angle) * radial,
      y,
      Math.sin(angle) * radial,
    );
    centers[rank] = normal.clone().multiplyScalar(planetRadius);
    const tangentA = new THREE.Vector3()
      .crossVectors(
        normal,
        Math.abs(normal.y) > 0.88
          ? new THREE.Vector3(1, 0, 0)
          : new THREE.Vector3(0, 1, 0),
      )
      .normalize();
    const tangentB = new THREE.Vector3().crossVectors(normal, tangentA).normalize();
    const community = data.communities[rank];
    const ordered = [...community.nodes].sort(
      (a, b) =>
        data.nodes[b].degree - data.nodes[a].degree ||
        data.nodes[a].id.localeCompare(data.nodes[b].id),
    );
    for (let localIndex = 0; localIndex < ordered.length; localIndex += 1) {
      const nodeIndex = ordered[localIndex];
      const localRadius = localIndex === 0 ? 0 : 0.72 * Math.sqrt(localIndex);
      const localAngle = localIndex * goldenAngle + (hash(community.id) % 360);
      const depth = ((hash(data.nodes[nodeIndex].id) % 1000) / 1000 - 0.5) * 5;
      positions[nodeIndex] = normal
        .clone()
        .multiplyScalar(planetRadius + depth)
        .addScaledVector(tangentA, Math.cos(localAngle) * localRadius)
        .addScaledVector(tangentB, Math.sin(localAngle) * localRadius);
    }
  }
  return { positions, centers };
}

const layout = createPlanetPositions();
function createSubsetPositions(indices) {
  const grouped = new Map();
  for (const originalIndex of indices) {
    const community = data.nodes[originalIndex].community;
    if (!grouped.has(community)) grouped.set(community, []);
    grouped.get(community).push(originalIndex);
  }
  const orderedCommunities = [...grouped.keys()].sort(
    (a, b) => communityRank.get(a) - communityRank.get(b),
  );
  const output = new Map();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let rank = 0; rank < orderedCommunities.length; rank += 1) {
    const communityId = orderedCommunities[rank];
    const y = 1 - (2 * (rank + 0.5)) / orderedCommunities.length;
    const radial = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = rank * goldenAngle;
    const normal = new THREE.Vector3(
      Math.cos(angle) * radial,
      y,
      Math.sin(angle) * radial,
    );
    const tangentA = new THREE.Vector3()
      .crossVectors(
        normal,
        Math.abs(normal.y) > 0.88
          ? new THREE.Vector3(1, 0, 0)
          : new THREE.Vector3(0, 1, 0),
      )
      .normalize();
    const tangentB = new THREE.Vector3().crossVectors(normal, tangentA).normalize();
    const members = grouped
      .get(communityId)
      .slice()
      .sort(
        (a, b) =>
          data.nodes[b].degree - data.nodes[a].degree ||
          data.nodes[a].id.localeCompare(data.nodes[b].id),
      );
    for (let localIndex = 0; localIndex < members.length; localIndex += 1) {
      const originalIndex = members[localIndex];
      const localRadius = localIndex === 0 ? 0 : 0.72 * Math.sqrt(localIndex);
      const localAngle = localIndex * goldenAngle + (hash(communityId) % 360);
      const depth =
        ((hash(data.nodes[originalIndex].id) % 1000) / 1000 - 0.5) * 5;
      output.set(
        originalIndex,
        normal
          .clone()
          .multiplyScalar(100 + depth)
          .addScaledVector(tangentA, Math.cos(localAngle) * localRadius)
          .addScaledVector(tangentB, Math.sin(localAngle) * localRadius),
      );
    }
  }
  return indices.map((index) => output.get(index));
}
const atlasPositions = createSubsetPositions(data.atlas);
const canvas = document.getElementById("planet");
const stage = canvas.parentElement;
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance",
});
renderer.setClearColor(0x090a13, 1);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1000);
camera.position.set(0, 4, 285);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 125;
controls.maxDistance = 680;
controls.rotateSpeed = 0.42;
controls.zoomSpeed = 0.7;
controls.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
controls.autoRotateSpeed = 0.38;

const planetGroup = new THREE.Group();
scene.add(planetGroup);

const atmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(106, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { glowColor: { value: new THREE.Color("#426d89") } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main(){
        vNormal=normalize(normalMatrix*normal);
        vec4 world=modelMatrix*vec4(position,1.0);
        vWorld=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vWorld;
      uniform vec3 glowColor;
      void main(){
        vec3 viewDir=normalize(cameraPosition-vWorld);
        float rim=pow(1.0-max(dot(vNormal,viewDir),0.0),3.2);
        gl_FragColor=vec4(glowColor,rim*0.16);
      }`,
  }),
);
planetGroup.add(atmosphere);

const pointMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexColors: true,
  blending: THREE.AdditiveBlending,
  uniforms: { pixelRatio: { value: renderer.getPixelRatio() } },
  vertexShader: `
    attribute float size;
    varying vec3 vColor;
    void main(){
      vColor=color;
      vec4 mv=modelViewMatrix*vec4(position,1.0);
      gl_PointSize=clamp(size*(250.0/-mv.z),1.25,15.0);
      gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader: `
    varying vec3 vColor;
    void main(){
      vec2 p=gl_PointCoord-0.5;
      float d=dot(p,p);
      if(d>0.25) discard;
      float core=1.0-smoothstep(0.03,0.25,d);
      gl_FragColor=vec4(vColor,0.48+core*0.52);
    }`,
});

const lineMaterial = new THREE.LineBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.105,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const highlightLineMaterial = new THREE.LineBasicMaterial({
  color: "#f1c75b",
  transparent: true,
  opacity: 0.88,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const selectionMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  depthTest: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.0);
      gl_PointSize=26.0;
      gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader: `
    void main(){
      vec2 p=gl_PointCoord-0.5;
      float radius=length(p);
      if(radius>0.5) discard;
      float core=1.0-smoothstep(0.0,0.16,radius);
      float ring=1.0-smoothstep(0.015,0.055,abs(radius-0.34));
      float halo=1.0-smoothstep(0.16,0.5,radius);
      vec3 color=mix(vec3(0.39,0.85,0.80),vec3(1.0),core+ring*0.72);
      gl_FragColor=vec4(color,max(core,ring)*0.96+halo*0.24);
    }`,
});

let points = null;
let edgeLines = null;
let selectionPoint = null;
let highlightLines = null;
let currentMode = "atlas";
let currentIndices = [];
let displayNodes = [];
let displayPositions = [];
let displayIndexByOriginal = new Map();
let selectedOriginalIndex = null;
let edgesVisible = true;

function disposeObject(object) {
  if (!object) return;
  planetGroup.remove(object);
  object.geometry?.dispose();
}

function datasetForMode(mode) {
  if (mode === "communities") {
    return {
      indices: data.communities.map((_, index) => index),
      nodes: data.communities.map((community) => ({
        id: `community:${community.id}`,
        label: community.label,
        community: community.id,
        communityName: community.label,
        source: "",
        location: "",
        type: "community",
        degree: community.bridges,
        size: community.size,
      })),
      positions: layout.centers,
      edges: data.communityEdges.map(([source, target, weight]) => [
        source,
        target,
        `bridge:${weight}`,
      ]),
      original: false,
    };
  }
  const indices =
    mode === "atlas"
      ? data.atlas
      : data.nodes.map((_, index) => index);
  const allowed = new Set(indices);
  const indexMap = new Map(indices.map((original, index) => [original, index]));
  return {
    indices,
    nodes: indices.map((index) => data.nodes[index]),
    positions:
      mode === "atlas"
        ? atlasPositions
        : indices.map((index) => layout.positions[index]),
    edges: data.edges
      .filter(([source, target]) => allowed.has(source) && allowed.has(target))
      .map(([source, target, relation]) => [
        indexMap.get(source),
        indexMap.get(target),
        relation,
      ]),
    original: true,
  };
}

function buildMode(mode) {
  const dataset = datasetForMode(mode);
  currentMode = mode;
  currentIndices = dataset.indices;
  displayNodes = dataset.nodes;
  displayPositions = dataset.positions;
  displayIndexByOriginal = new Map(
    dataset.original
      ? dataset.indices.map((original, index) => [original, index])
      : [],
  );
  selectedOriginalIndex = null;
  disposeObject(points);
  disposeObject(edgeLines);
  disposeObject(selectionPoint);
  disposeObject(highlightLines);
  selectionPoint = null;
  highlightLines = null;

  const positionArray = new Float32Array(dataset.nodes.length * 3);
  const colorArray = new Float32Array(dataset.nodes.length * 3);
  const sizeArray = new Float32Array(dataset.nodes.length);
  for (let index = 0; index < dataset.nodes.length; index += 1) {
    const position = dataset.positions[index];
    position.toArray(positionArray, index * 3);
    communityColor(dataset.nodes[index].community).toArray(colorArray, index * 3);
    sizeArray[index] =
      dataset.nodes[index].type === "community"
        ? Math.min(13, 4.8 + Math.sqrt(dataset.nodes[index].size ?? 1) * 0.42)
        : Math.min(9, 3.1 + Math.sqrt(dataset.nodes[index].degree ?? 1) * 0.42);
  }
  const pointGeometry = new THREE.BufferGeometry();
  pointGeometry.setAttribute("position", new THREE.BufferAttribute(positionArray, 3));
  pointGeometry.setAttribute("color", new THREE.BufferAttribute(colorArray, 3));
  pointGeometry.setAttribute("size", new THREE.BufferAttribute(sizeArray, 1));
  points = new THREE.Points(pointGeometry, pointMaterial);
  points.userData.dataset = dataset;
  planetGroup.add(points);

  const edgePositions = new Float32Array(dataset.edges.length * 6);
  const edgeColors = new Float32Array(dataset.edges.length * 6);
  for (let index = 0; index < dataset.edges.length; index += 1) {
    const [source, target] = dataset.edges[index];
    dataset.positions[source].toArray(edgePositions, index * 6);
    dataset.positions[target].toArray(edgePositions, index * 6 + 3);
    const sourceColor = communityColor(dataset.nodes[source].community);
    const targetColor = communityColor(dataset.nodes[target].community);
    sourceColor.toArray(edgeColors, index * 6);
    targetColor.toArray(edgeColors, index * 6 + 3);
  }
  const edgeGeometry = new THREE.BufferGeometry();
  edgeGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(edgePositions, 3),
  );
  edgeGeometry.setAttribute("color", new THREE.BufferAttribute(edgeColors, 3));
  edgeLines = new THREE.LineSegments(edgeGeometry, lineMaterial);
  edgeLines.visible = edgesVisible;
  planetGroup.add(edgeLines);

  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.setAttribute("aria-selected", String(button.dataset.mode === mode));
  });
  document.getElementById("view-stats").textContent =
    `${dataset.nodes.length.toLocaleString("pt-BR")} nós · ${dataset.edges.length.toLocaleString("pt-BR")} ligações`;
  document.getElementById("mode-summary").textContent =
    `${dataset.nodes.length.toLocaleString("pt-BR")} nós · ${dataset.edges.length.toLocaleString("pt-BR")} arestas`;
  document.getElementById("info-content").className = "empty";
  document.getElementById("info-content").textContent =
    "Selecione qualquer ponto do planeta.";
  renderCommunityList();
  render();
}

function showNode(displayIndex) {
  const node = displayNodes[displayIndex];
  if (!node) return;
  if (mobileQuery.matches) sidebar.dataset.collapsed = "false";
  const position = displayPositions[displayIndex];
  selectedOriginalIndex =
    currentMode === "communities" ? null : currentIndices[displayIndex];
  disposeObject(selectionPoint);
  disposeObject(highlightLines);
  const selectionGeometry = new THREE.BufferGeometry().setFromPoints([position]);
  selectionPoint = new THREE.Points(selectionGeometry, selectionMaterial);
  planetGroup.add(selectionPoint);

  let related = [];
  if (currentMode === "communities") {
    const communityIndex = communityRank.get(node.community);
    related = data.communityEdges
      .filter(([source, target]) => source === communityIndex || target === communityIndex)
      .slice(0, 24)
      .map(([source, target, weight]) => {
        const neighborIndex = source === communityIndex ? target : source;
        return {
          label: data.communities[neighborIndex].label,
          displayIndex: neighborIndex,
          relation: `${weight} pontes`,
        };
      });
  } else {
    related = neighbors[selectedOriginalIndex]
      .slice()
      .sort((a, b) => data.nodes[b[0]].degree - data.nodes[a[0]].degree)
      .slice(0, 24)
      .map(([neighborIndex, relation]) => ({
        label: data.nodes[neighborIndex].label,
        displayIndex: displayIndexByOriginal.get(neighborIndex),
        relation,
        originalIndex: neighborIndex,
      }));
  }

  const linePoints = [];
  for (const relatedNode of related) {
    if (relatedNode.displayIndex === undefined) continue;
    linePoints.push(position, displayPositions[relatedNode.displayIndex]);
  }
  if (linePoints.length) {
    highlightLines = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(linePoints),
      highlightLineMaterial,
    );
    planetGroup.add(highlightLines);
  }

  const info = document.getElementById("info-content");
  info.className = "";
  info.innerHTML = `
    <h2>${escapeHtml(node.label)}</h2>
    <div class="fields">
      <span><b>Tipo:</b> ${escapeHtml(node.type)}</span>
      <span><b>Comunidade:</b> ${escapeHtml(node.communityName)}</span>
      ${node.source ? `<span><b>Origem:</b> ${escapeHtml(node.source)}</span>` : ""}
      <span><b>Conexões:</b> ${Number(node.degree ?? 0).toLocaleString("pt-BR")}</span>
    </div>
    <div class="neighbors">${related
      .filter((item) => item.displayIndex !== undefined)
      .slice(0, 14)
      .map(
        (item) =>
          `<button class="neighbor" data-display-index="${item.displayIndex}" title="${escapeHtml(item.relation)}">${escapeHtml(item.label)}</button>`,
      )
      .join("")}</div>`;
  info.querySelectorAll("[data-display-index]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.displayIndex);
      showNode(index);
      focusPosition(displayPositions[index], 152);
    });
  });
  render();
}

function focusPosition(position, distance = 145) {
  const direction = position.clone().normalize();
  controls.target.copy(position.clone().multiplyScalar(0.15));
  camera.position.copy(direction.multiplyScalar(distance));
  controls.update();
}

function focusCommunity(communityId) {
  const rank = communityRank.get(communityId);
  if (rank === undefined) return;
  if (currentMode === "communities") {
    showNode(rank);
    focusPosition(layout.centers[rank], 150);
    return;
  }
  const member = data.communities[rank].nodes.find((index) =>
    displayIndexByOriginal.has(index),
  );
  if (member === undefined) {
    buildMode("full");
  }
  const displayIndex = displayIndexByOriginal.get(member);
  if (displayIndex !== undefined) {
    showNode(displayIndex);
    focusPosition(displayPositions[displayIndex], 155);
  }
}

function renderCommunityList() {
  const visibleCommunities =
    currentMode === "atlas"
      ? new Set(displayNodes.map((node) => node.community))
      : new Set(data.communities.map((community) => community.id));
  const list = document.getElementById("community-list");
  list.innerHTML = data.communities
    .filter((community) => visibleCommunities.has(community.id))
    .slice(0, 90)
    .map(
      (community) => `
        <button class="community-item" data-community="${escapeHtml(community.id)}">
          <i class="community-swatch" style="background:${communityColor(community.id).getStyle()}"></i>
          <span class="community-label">${escapeHtml(community.label)}</span>
          <span class="community-count">${community.size}</span>
        </button>`,
    )
    .join("");
  list.querySelectorAll("[data-community]").forEach((button) => {
    button.addEventListener("click", () =>
      focusCommunity(button.dataset.community),
    );
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const raycaster = new THREE.Raycaster();
raycaster.params.Points.threshold = 1.65;
const pointer = new THREE.Vector2();
const tooltip = document.getElementById("tooltip");
let hoveredDisplayIndex = null;

function pick(event, commit = false) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObject(points, false)[0];
  hoveredDisplayIndex = hit?.index ?? null;
  if (hoveredDisplayIndex === null) {
    tooltip.style.display = "none";
    canvas.style.cursor = "grab";
    return;
  }
  const node = displayNodes[hoveredDisplayIndex];
  canvas.style.cursor = "pointer";
  tooltip.style.display = "block";
  tooltip.style.left = `${Math.min(rect.width - 270, event.clientX - rect.left + 14)}px`;
  tooltip.style.top = `${Math.max(10, event.clientY - rect.top - 12)}px`;
  tooltip.innerHTML = `<b>${escapeHtml(node.label)}</b><small>${escapeHtml(node.communityName)} · ${node.degree ?? 0} conexões</small>`;
  if (commit) showNode(hoveredDisplayIndex);
}

canvas.addEventListener("pointermove", (event) => pick(event));
canvas.addEventListener("click", (event) => pick(event, true));
canvas.addEventListener("dblclick", () => {
  if (hoveredDisplayIndex !== null) {
    focusPosition(displayPositions[hoveredDisplayIndex], 142);
  }
});
canvas.addEventListener("pointerleave", () => {
  tooltip.style.display = "none";
});

const search = document.getElementById("search");
const searchResults = document.getElementById("search-results");
search.addEventListener("input", () => {
  const query = search.value.trim().toLowerCase();
  if (!query) {
    searchResults.style.display = "none";
    return;
  }
  const matches = data.nodes
    .map((node, index) => ({ node, index }))
    .filter(({ node }) =>
      `${node.label} ${node.source} ${node.communityName}`
        .toLowerCase()
        .includes(query),
    )
    .sort((a, b) => b.node.degree - a.node.degree)
    .slice(0, 18);
  searchResults.innerHTML = matches
    .map(
      ({ node, index }) => `
        <button class="search-result" data-original-index="${index}">
          <b>${escapeHtml(node.label)}</b>
          <small>${escapeHtml(node.communityName)} · ${escapeHtml(node.source || node.type)}</small>
        </button>`,
    )
    .join("");
  searchResults.style.display = matches.length ? "block" : "none";
});
search.addEventListener("focus", () => {
  if (mobileQuery.matches) sidebar.dataset.collapsed = "false";
});
searchResults.addEventListener("click", (event) => {
  const button = event.target.closest("[data-original-index]");
  if (!button) return;
  const originalIndex = Number(button.dataset.originalIndex);
  if (!displayIndexByOriginal.has(originalIndex)) buildMode("full");
  const displayIndex = displayIndexByOriginal.get(originalIndex);
  showNode(displayIndex);
  focusPosition(displayPositions[displayIndex], 145);
  search.value = "";
  searchResults.style.display = "none";
});

document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => buildMode(button.dataset.mode));
});
document.getElementById("reset-camera").addEventListener("click", () => {
  controls.target.set(0, 0, 0);
  camera.position.set(0, 4, defaultCameraDistance());
  controls.update();
});
document.getElementById("toggle-rotate").addEventListener("click", (event) => {
  controls.autoRotate = !controls.autoRotate;
  event.currentTarget.setAttribute("aria-pressed", String(controls.autoRotate));
});
document.getElementById("toggle-edges").addEventListener("click", (event) => {
  edgesVisible = !edgesVisible;
  if (edgeLines) edgeLines.visible = edgesVisible;
  event.currentTarget.setAttribute("aria-pressed", String(edgesVisible));
  render();
});
document.getElementById("fullscreen").addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
});

function resize() {
  const width = Math.max(1, stage.clientWidth);
  const height = Math.max(1, stage.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  const responsiveMode = camera.aspect < 0.72 ? "mobile" : "desktop";
  if (camera.userData.responsiveMode !== responsiveMode) {
    camera.userData.responsiveMode = responsiveMode;
    camera.position
      .normalize()
      .multiplyScalar(defaultCameraDistance());
    controls.update();
  }
}
function defaultCameraDistance() {
  return stage.clientWidth / Math.max(stage.clientHeight, 1) < 0.72
    ? 570
    : 285;
}
window.addEventListener("resize", resize);
resize();

let frames = 0;
let frameWindow = performance.now();
function render() {
  renderer.render(scene, camera);
}
function animate(now) {
  controls.update();
  render();
  frames += 1;
  if (now - frameWindow > 1500) {
    const fps = Math.round((frames * 1000) / (now - frameWindow));
    document.getElementById("render-status").textContent = `GPU · ${fps} fps`;
    frames = 0;
    frameWindow = now;
  }
  requestAnimationFrame(animate);
}

document.getElementById("global-stats").textContent =
  `${data.nodes.length.toLocaleString("pt-BR")} nós · ${data.edges.length.toLocaleString("pt-BR")} arestas`;
document.getElementById("community-total").textContent =
  `${data.communities.length.toLocaleString("pt-BR")} grupos`;
buildMode("atlas");
requestAnimationFrame(animate);

window.__GRAPHIFY_PLANET_READY__ = true;
window.__GRAPHIFY_PLANET__ = {
  renderer,
  scene,
  camera,
  setMode: buildMode,
  selectById(id) {
    const originalIndex = nodeIndexById.get(id);
    if (originalIndex === undefined) return false;
    if (!displayIndexByOriginal.has(originalIndex)) buildMode("full");
    showNode(displayIndexByOriginal.get(originalIndex));
    return true;
  },
  metrics() {
    return {
      mode: currentMode,
      nodes: displayNodes.length,
      edges: (edgeLines?.geometry.attributes.position.count ?? 0) / 2,
      calls: renderer.info.render.calls,
      points: renderer.info.render.points,
      lines: renderer.info.render.lines,
    };
  },
  pixelSignal() {
    render();
    const gl = renderer.getContext();
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const sample = new Uint8Array(4);
    let colored = 0;
    for (let y = 1; y < 10; y += 1) {
      for (let x = 1; x < 14; x += 1) {
        gl.readPixels(
          Math.floor((width * x) / 14),
          Math.floor((height * y) / 10),
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          sample,
        );
        if (sample[0] + sample[1] + sample[2] > 65) colored += 1;
      }
    }
    return colored;
  },
};
