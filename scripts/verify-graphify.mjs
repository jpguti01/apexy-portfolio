import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { performance } from "node:perf_hooks";

const root = process.cwd();
const outDir = path.join(root, "graphify-out");
const config = JSON.parse(
  await readFile(path.join(root, "graphify.config.json"), "utf8"),
);
const budgets = config.performanceBudgets;
const headed = process.argv.includes("--headed");
const failures = [];
const warnings = [];
const results = {};

function check(condition, message) {
  if (!condition) failures.push(message);
}

function contentType(file) {
  if (file.endsWith(".html")) return "text/html; charset=utf-8";
  if (file.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (file.endsWith(".json")) return "application/json; charset=utf-8";
  if (file.endsWith(".png")) return "image/png";
  return "application/octet-stream";
}

async function inspectArtifacts() {
  const graph = JSON.parse(await readFile(path.join(outDir, "graph.json"), "utf8"));
  const labels = JSON.parse(
    await readFile(path.join(outDir, ".graphify_labels.json"), "utf8"),
  );
  const planetDataSource = await readFile(
    path.join(outDir, "planet-data.js"),
    "utf8",
  );
  const planetData = JSON.parse(
    planetDataSource
      .replace(/^window\.GRAPHIFY_PLANET_DATA=/, "")
      .replace(/;$/, ""),
  );
  const nodes = graph.nodes ?? [];
  const edges = graph.links ?? graph.edges ?? [];
  const nodeIds = new Set(nodes.map((node) => node.id));
  const pairKeys = new Set();
  let dangling = 0;
  let selfLoops = 0;
  let duplicates = 0;

  for (const edge of edges) {
    const source = edge.source ?? edge.from;
    const target = edge.target ?? edge.to;
    if (!nodeIds.has(source) || !nodeIds.has(target)) dangling += 1;
    if (source === target) selfLoops += 1;
    const key = `${source}\u0000${target}\u0000${edge.relation ?? ""}`;
    if (pairKeys.has(key)) duplicates += 1;
    pairKeys.add(key);
  }

  const artifacts = [
    "index.html",
    "graph-planet.html",
    "planet-data.js",
    "vendor/graphify-planet.min.js",
    "GRAPH_REPORT.md",
    "sanitization.json",
  ];
  for (const artifact of artifacts) {
    check(existsSync(path.join(outDir, artifact)), `missing artifact: ${artifact}`);
  }

  const planetHtml = await readFile(
    path.join(outDir, "graph-planet.html"),
    "utf8",
  );
  check(!planetHtml.includes("https://"), "planet HTML depends on a remote runtime");
  check(
    planetHtml.includes("./vendor/graphify-planet.min.js"),
    "planet HTML does not use the local WebGL bundle",
  );
  check(planetHtml.includes('id="search"'), "planet HTML is missing search");

  check(nodes.length > 0, "graph has no nodes");
  check(edges.length > 0, "graph has no edges");
  check(dangling === 0, `${dangling} dangling edges`);
  check(selfLoops === 0, `${selfLoops} self loops`);
  check(duplicates === 0, `${duplicates} duplicate relation edges`);
  check(
    Object.values(labels).every((label) => !String(label).startsWith("Community ")),
    "placeholder community labels remain",
  );

  results.graph = {
    nodes: nodes.length,
    edges: edges.length,
    communities: Object.keys(labels).length,
    dangling,
    selfLoops,
    duplicates,
    atlasNodes: planetData.atlas.length,
  };
}

function serveGraph() {
  return new Promise((resolve) => {
    const server = createServer(async (request, response) => {
      try {
        const url = new URL(request.url ?? "/", "http://127.0.0.1");
        const requested = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
        const relative = requested.replace(/^[/\\]+/, "");
        const file = path.resolve(outDir, relative);
        if (!file.startsWith(path.resolve(outDir) + path.sep)) {
          response.writeHead(403).end("Forbidden");
          return;
        }
        const body = await readFile(file);
        response.writeHead(200, {
          "content-type": contentType(file),
          "cache-control": "no-store",
        });
        response.end(body);
      } catch {
        response.writeHead(404).end("Not found");
      }
    });
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}`,
      });
    });
  });
}

async function probeEventLoop(page) {
  const started = performance.now();
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => setTimeout(resolve, 0));
      }),
  );
  return Math.round(performance.now() - started);
}

async function canvasSignal(page) {
  return page.evaluate(() => {
    const canvases = [...document.querySelectorAll("canvas")];
    let colored = 0;
    for (const canvas of canvases) {
      const context = canvas.getContext("2d");
      if (!context || canvas.width === 0 || canvas.height === 0) continue;
      const width = canvas.width;
      const height = canvas.height;
      const pixels = context.getImageData(0, 0, width, height).data;
      const stride = Math.max(4, Math.floor((width * height) / 12000) * 4);
      for (let index = 0; index < pixels.length; index += stride) {
        const alpha = pixels[index + 3];
        const delta =
          Math.abs(pixels[index] - 15) +
          Math.abs(pixels[index + 1] - 15) +
          Math.abs(pixels[index + 2] - 26);
        if (alpha > 30 && delta > 35) colored += 1;
      }
    }
    return { canvases: canvases.length, colored };
  });
}

async function waitForCanvasSignal(page, timeout) {
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector("canvas");
      if (!canvas || canvas.width === 0 || canvas.height === 0) return false;
      const context = canvas.getContext("2d");
      if (!context) return false;
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const stride = Math.max(4, Math.floor((canvas.width * canvas.height) / 3000) * 4);
      let colored = 0;
      for (let index = 0; index < pixels.length; index += stride) {
        const delta =
          Math.abs(pixels[index] - 15) +
          Math.abs(pixels[index + 1] - 15) +
          Math.abs(pixels[index + 2] - 26);
        if (pixels[index + 3] > 30 && delta > 35 && ++colored > 10) return true;
      }
      return false;
    },
    null,
    { timeout, polling: 250 },
  );
}

async function _measureGraph(browser, baseUrl, route, expectedNodes, budgetMs) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const browserErrors = [];
  page.on("pageerror", (error) => browserErrors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(`console: ${message.text()}`);
  });
  const started = performance.now();
  await page.goto(`${baseUrl}/${route}`, {
    waitUntil: "domcontentloaded",
    timeout: budgetMs,
  });
  await page.waitForFunction(
    () => typeof network !== "undefined" && typeof nodesDS !== "undefined" && nodesDS.length > 0,
    null,
    { timeout: budgetMs },
  );
  await page.locator("canvas").first().waitFor({ state: "visible", timeout: budgetMs });
  await waitForCanvasSignal(page, budgetMs);
  const interactiveMs = Math.round(performance.now() - started);
  const nodeCount = await page.evaluate(() => nodesDS.length);
  const edgeCount = await page.evaluate(() => edgesDS.length);
  const signal = await canvasSignal(page);
  const eventLoopMs = await probeEventLoop(page);

  await mkdir(path.join(outDir, "verification"), { recursive: true });
  await page.screenshot({
    path: path.join(
      outDir,
      "verification",
      route.replace(".html", "-overview.png"),
    ),
    fullPage: true,
  });
  const edgeToggle = page.locator("#toggle-edges");
  if (await edgeToggle.count()) {
    await edgeToggle.click();
    await page.screenshot({
      path: path.join(
        outDir,
        "verification",
        route.replace(".html", "-nodes.png"),
      ),
      fullPage: true,
    });
    await edgeToggle.click();
  }

  await page.locator("#search").fill("createClient");
  await page.locator(".search-item").first().waitFor({ state: "visible", timeout: 5000 });
  await page.locator(".search-item").first().click();
  const info = await page.locator("#info-content").innerText();
  const heapMb = await page.evaluate(() =>
    performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1024 / 1024) : null,
  );

  await page.screenshot({
    path: path.join(outDir, "verification", route.replace(".html", ".png")),
    fullPage: true,
  });

  check(nodeCount === expectedNodes, `${route}: expected ${expectedNodes} nodes, got ${nodeCount}`);
  check(interactiveMs <= budgetMs, `${route}: interactive time ${interactiveMs}ms exceeds ${budgetMs}ms`);
  check(signal.canvases > 0 && signal.colored > 10, `${route}: canvas appears blank`);
  check(eventLoopMs <= budgets.eventLoopProbeMs, `${route}: event loop stalled for ${eventLoopMs}ms`);
  check(info.includes("createClient"), `${route}: search did not open node information`);
  check(
    browserErrors.length <= budgets.maxBrowserErrors,
    `${route}: browser errors: ${browserErrors.join(" | ")}`,
  );
  if (heapMb !== null && heapMb > budgets.maxHeapMb) {
    failures.push(`${route}: JS heap ${heapMb}MB exceeds ${budgets.maxHeapMb}MB`);
  }

  await page.close();
  return {
    nodeCount,
    edgeCount,
    interactiveMs,
    eventLoopMs,
    heapMb,
    canvas: signal,
    browserErrors,
  };
}

async function measurePlanet(browser, baseUrl, viewport, label) {
  const page = await browser.newPage({ viewport });
  const browserErrors = [];
  page.on("pageerror", (error) =>
    browserErrors.push(`pageerror: ${error.message}`),
  );
  page.on("console", (message) => {
    if (message.type() === "error") {
      browserErrors.push(`console: ${message.text()}`);
    }
  });
  const started = performance.now();
  await page.goto(`${baseUrl}/index.html`, {
    waitUntil: "domcontentloaded",
    timeout: budgets.hubLoadMs,
  });
  await page.waitForFunction(
    () => window.__GRAPHIFY_PLANET_READY__ === true,
    null,
    { timeout: budgets.mapInteractiveMs },
  );
  await page.locator("#planet").waitFor({ state: "visible" });
  await page.waitForFunction(
    () => window.__GRAPHIFY_PLANET__.pixelSignal() > 20,
    null,
    { timeout: budgets.mapInteractiveMs, polling: 250 },
  );
  const interactiveMs = Math.round(performance.now() - started);
  const atlas = await page.evaluate(() => window.__GRAPHIFY_PLANET__.metrics());
  const pixelSignal = await page.evaluate(() =>
    window.__GRAPHIFY_PLANET__.pixelSignal(),
  );
  const eventLoopMs = await probeEventLoop(page);
  await page.screenshot({
    path: path.join(outDir, "verification", `planet-${label}-overview.png`),
    fullPage: true,
  });

  await page.locator("#search").fill("createClient");
  await page
    .locator(".search-result")
    .first()
    .waitFor({ state: "visible", timeout: 5000 });
  await page.locator(".search-result").first().click();
  const info = await page.locator("#info-content").innerText();
  await page.screenshot({
    path: path.join(
      outDir,
      "verification",
      `planet-${label}-selection.png`,
    ),
    fullPage: true,
  });

  await page.locator('[data-mode="full"]').click();
  await page.waitForFunction(
    (expected) =>
      window.__GRAPHIFY_PLANET__.metrics().mode === "full" &&
      window.__GRAPHIFY_PLANET__.metrics().nodes === expected,
    results.graph.nodes,
  );
  const full = await page.evaluate(() => window.__GRAPHIFY_PLANET__.metrics());
  await page.locator('[data-mode="communities"]').click();
  await page.waitForFunction(
    (expected) =>
      window.__GRAPHIFY_PLANET__.metrics().mode === "communities" &&
      window.__GRAPHIFY_PLANET__.metrics().nodes === expected,
    results.graph.communities,
  );
  const communities = await page.evaluate(() =>
    window.__GRAPHIFY_PLANET__.metrics(),
  );
  await page.locator('[data-mode="atlas"]').click();

  const heapMb = await page.evaluate(() =>
    performance.memory
      ? Math.round(performance.memory.usedJSHeapSize / 1024 / 1024)
      : null,
  );
  const viewportIntegrity = await page.evaluate(() => ({
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
    canvasWidth: document.querySelector("#planet")?.clientWidth ?? 0,
    canvasHeight: document.querySelector("#planet")?.clientHeight ?? 0,
  }));
  await page.screenshot({
    path: path.join(outDir, "verification", `planet-${label}.png`),
    fullPage: true,
  });

  check(
    interactiveMs <= budgets.mapInteractiveMs,
    `${label}: planet interactive time ${interactiveMs}ms exceeds ${budgets.mapInteractiveMs}ms`,
  );
  check(
    atlas.nodes === results.graph.atlasNodes,
    `${label}: expected ${results.graph.atlasNodes} Atlas nodes, got ${atlas.nodes}`,
  );
  check(
    full.nodes === results.graph.nodes && full.edges === results.graph.edges,
    `${label}: full mode does not expose the complete graph`,
  );
  check(
    communities.nodes === results.graph.communities,
    `${label}: community mode count mismatch`,
  );
  check(pixelSignal > 20, `${label}: WebGL canvas appears blank`);
  check(
    eventLoopMs <= budgets.eventLoopProbeMs,
    `${label}: event loop stalled for ${eventLoopMs}ms`,
  );
  check(info.includes("createClient"), `${label}: search did not inspect a node`);
  check(
    browserErrors.length <= budgets.maxBrowserErrors,
    `${label}: browser errors: ${browserErrors.join(" | ")}`,
  );
  check(
    !viewportIntegrity.horizontalOverflow,
    `${label}: horizontal viewport overflow`,
  );
  check(
    viewportIntegrity.canvasWidth > 250 && viewportIntegrity.canvasHeight > 250,
    `${label}: canvas collapsed`,
  );
  if (heapMb !== null && heapMb > budgets.maxHeapMb) {
    failures.push(
      `${label}: JS heap ${heapMb}MB exceeds ${budgets.maxHeapMb}MB`,
    );
  }
  await page.close();
  return {
    interactiveMs,
    eventLoopMs,
    heapMb,
    pixelSignal,
    atlas,
    full,
    communities,
    viewportIntegrity,
    browserErrors,
  };
}

async function main() {
  await inspectArtifacts();
  if (failures.length) throw new Error(failures.join("\n"));

  const { server, baseUrl } = await serveGraph();
  const browser = await chromium.launch({
    headless: !headed,
    args: ["--enable-precise-memory-info"],
  });
  try {
    results.planetDesktop = await measurePlanet(
      browser,
      baseUrl,
      { width: 1440, height: 900 },
      "desktop",
    );
    results.planetMobile = await measurePlanet(
      browser,
      baseUrl,
      { width: 390, height: 844 },
      "mobile",
    );
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }

  const report = {
    verifiedAt: new Date().toISOString(),
    passed: failures.length === 0,
    failures,
    warnings,
    budgets,
    results,
  };
  await writeFile(
    path.join(outDir, "health.json"),
    JSON.stringify(report, null, 2),
  );
  const markdown = `# Graphify Health

- Status: ${report.passed ? "PASS" : "FAIL"}
- Nodes: ${results.graph.nodes}
- Edges: ${results.graph.edges}
- Communities: ${results.graph.communities}
- Planet desktop interactive: ${results.planetDesktop.interactiveMs} ms
- Planet mobile interactive: ${results.planetMobile.interactiveMs} ms
- Planet desktop heap: ${results.planetDesktop.heapMb ?? "n/a"} MB
- Planet mobile heap: ${results.planetMobile.heapMb ?? "n/a"} MB
- Integrity: ${results.graph.dangling} dangling, ${results.graph.selfLoops} self-loops, ${results.graph.duplicates} duplicates
`;
  await writeFile(path.join(outDir, "HEALTH.md"), markdown);

  if (failures.length) {
    throw new Error(failures.join("\n"));
  }
  console.log(
    `[graphify verify] PASS: planet ${results.planetDesktop.interactiveMs}ms desktop, ${results.planetMobile.interactiveMs}ms mobile, ${results.graph.nodes} nodes.`,
  );
}

main().catch(async (error) => {
  console.error(`[graphify verify] FAIL\n${error.message}`);
  process.exit(1);
});
