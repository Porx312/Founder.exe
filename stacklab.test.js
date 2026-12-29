import { test } from "node:test";
import assert from "node:assert/strict";
import { simulate, canLink, valid, sample, plan } from "./src/lab/model.js";
import { convexTest } from "convex-test";
import schema from "./convex/schema.js";
import { labScript } from "./convex/checks.js";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("StackLab · Redis incident and capacity recovery", () => {
  const g = sample();
  assert.equal(simulate(g).stats[6].in, 540);
  g.nodes[4].up = false;
  assert.equal(simulate(g).ok, 700);
  assert.equal(simulate(g).failed, 1100);
  g.nodes[5].cap = 2000;
  assert.equal(simulate(g).failed, 0);
});
test("Balancer removes stopped targets. Cache hits survive database outage", () => {
  const g = sample();
  g.nodes[2].up = false;
  assert.equal(simulate(g).flows["2,4"], 1800);
  assert.equal(simulate(g).ok, 1200);
  g.nodes[2].up = true;
  g.nodes[5].up = false;
  assert.equal(simulate(g).ok, 1260);
});
test("Conserve throughput across scenarios, load levels and failures", () => {
  for (let i = 0; i < 4; i++) {
    const g = sample(i);
    for (let mask = 0; mask < 2 ** g.nodes.length; mask++) {
      g.nodes.forEach((n, j) => (n.up = !!(mask & (1 << j))));
      for (const rate of [0, 20, 1055, 10000]) {
        const r = simulate(g, rate);
        assert.ok(
          Math.abs(
            r.input -
              r.ok -
              Object.values(r.stats).reduce((a, v) => a + v.loss, 0),
          ) < 1e-6,
        );
        assert.ok(Number.isFinite(r.latency));
      }
    }
  }
});
test("Reject cycles, terminal outputs, duplicate edges and invalid imports", () => {
  const g = sample();
  for (const e of [
    [3, 2],
    [6, 2],
    [2, 3],
    [2, 1],
    [9, 1],
  ]) {
    assert.equal(canLink(g, ...e), false);
    assert.equal(valid({ ...g, edges: [...g.edges, e] }), false);
  }
  assert.equal(valid({ ...g, nodes: [null] }), false);
});
test("Generated drafts can only use allowed components", () => {
  const g = plan(
    JSON.stringify({
      tiers: [["users"], ["lb"], ["api", "api"], ["db"]],
      rps: 2000,
    }),
  );
  assert.equal(g.edges.length, 5);
  assert.equal(simulate(g).ok, 700);
  assert.throws(() =>
    plan('{"rps":1000,"tiers":[["users"],["shell"],["store"]]}'),
  );
});
test("Convex room revisions require the code and reject stale edits", async () => {
  process.env.PREVIEW_CODE = "demo";
  const t = convexTest(schema, {
    "./_generated/api.js": () => ({}),
    "./studio.js": () => import("./convex/studio.js"),
  });
  const who = { studio: crypto.randomUUID(), code: "demo" };
  const args = { ...who, snapshot: JSON.stringify(sample()), revision: 0 };
  await assert.rejects(
    t.mutation("studio:commitLab", { ...args, code: "invalid" }),
  );
  assert.equal(await t.mutation("studio:commitLab", args), 1);
  await assert.rejects(t.mutation("studio:commitLab", args));
  assert.deepEqual(
    JSON.parse(await t.query("studio:load", who)).layout,
    sample(),
  );
});
test("Daytona experiment script runs actual SQLite lookups locally", () => {
  const cwd = mkdtempSync(join(tmpdir(), "lab-"));
  try {
    writeFileSync(join(cwd, "config.json"), "[1800,70]");
    const r = JSON.parse(execFileSync("python3", ["-c", labScript], { cwd }));
    assert.equal(r.direct.reads, 1800);
    assert.equal(r.cached.reads, 540);
  } finally {
    rmSync(cwd, { recursive: true });
  }
});
import {
  parseSource,
  repoFiles,
  documentation,
  generate,
} from "./src/lab/source.js";
test("GitHub links normalize to repository or raw Markdown", () => {
  assert.equal(
    parseSource("github.com/Porx312/Founder.exe.git/").repo,
    "Porx312/Founder.exe",
  );
  assert.equal(
    parseSource("https://github.com/org/my-project/blob/main/README.md#api")
      .url,
    "https://raw.githubusercontent.com/org/my-project/main/README.md",
  );
  for (const url of [
    "https://user:token@server.org",
    "http://example.org",
    "https://127.0.0.1/test",
    "https://github.com/owner",
    "https://example.org/docs?token=hidden",
  ])
    assert.throws(() => parseSource(url));
});
test("A README example never silently adds Redis to a manifest-based import", async (t) => {
  mockFetch(t, async (url) => {
    if (url.endsWith("/contents"))
      return Response.json(
        ["package.json", "readme.md", ".env"].map((name) => ({
          name,
          type: "file",
        })),
      );
    if (url.endsWith("/package.json"))
      return Response.json({
        dependencies: { vite: "*", convex: "*" },
        scripts: { build: "redis" },
      });
    assert.ok(url.endsWith("/readme.md"));
    return new Response("Try the simulation with Redis.");
  });
  const files = await repoFiles("team/sample", new AbortController().signal);
  assert.equal(files.length, 2);
  const { graph, optional } = generate("test", files);
  assert.deepEqual(
    graph.nodes.map((n) => n.name),
    ["Clients", "Web app", "Convex"],
  );
  assert.equal(optional.cache.name, "Redis");
  assert.equal(
    generate("test", files, null, true).graph.nodes[2].name,
    "Redis",
  );
});
test("Document extraction skips embedded scripts and creates a runnable graph", async (t) => {
  mockFetch(
    t,
    async () =>
      new Response(
        "<script>Cloudflare</script><nav>Redis</nav><main>Our API uses FastAPI and MongoDB.</main>",
      ),
  );
  const files = await documentation(
    "https://docs.example.org",
    new AbortController().signal,
  );
  const { graph } = generate("Docs", files);
  assert.deepEqual(
    graph.nodes.map((n) => n.name),
    ["Clients", "FastAPI", "MongoDB"],
  );
  assert.equal(simulate(graph).ok, 500);
  assert.throws(() =>
    generate("empty", [{ name: "Documentation", text: "Welcome!" }]),
  );
});

function mockFetch(t, handler) {
  const previous = globalThis.fetch;
  globalThis.fetch = t.mock.fn(handler);
  t.after(() => (globalThis.fetch = previous));
}
import { scan, select, summaries } from "./src/lab/scan.js";
import { architecture, trace } from "./src/lab/trace.js";
test("Paired request and route link frontend to backend with source evidence", () => {
  const report = trace([
    { name: "src/web.js", text: 'import "./form"\nfetch("/users")' },
    { name: "src/form.ts", text: '// import "mongodb"' },
    {
      name: "server/index.ts",
      text: 'import { Pool } from "pg"\nrouter.get("/users",list)\nimport * as Sentry from "@sentry/node"',
    },
  ]);
  assert.equal(report.modules.length, 2);
  const link = report.rows.find((e) => e.a === "Web app" && e.b === "Backend");
  assert.deepEqual(
    link.refs.map((r) => r.line),
    [2, 2],
  );
  const { graph, proof } = architecture(report, "Test");
  assert.ok(valid(graph));
  assert.equal(graph.nodes.length, 4);
  assert.equal(Object.keys(proof).length, 2);
  assert.equal(simulate(graph).ok, 500);
  assert.equal(
    graph.nodes.some((n) => n.name === "Sentry"),
    false,
  );
});
test("Compose dependencies keep branches and exclude cycles from simulation", () => {
  const report = trace([
    {
      name: "deploy/compose.yaml",
      text: "services:\n  api:\n    depends_on: [db, redis]\n  db:\n    image: postgres\n  redis:\n    image: redis",
    },
  ]);
  assert.equal(report.rows.length, 2);
  const { graph } = architecture(report, "Test");
  assert.ok(valid(graph));
  assert.ok(graph.nodes.some((n) => n.k === "cache"));
});
test("GitHub scan prioritizes services over source noise, excludes keys and tests", () => {
  const tree = Array.from({ length: 75 }, (_, n) => ({
    type: "blob",
    size: 140,
    path: "src/page" + n + ".js",
  }));
  for (const path of [
    "server/index.js",
    "convex/studio.js",
    "test/ex.js",
    "node_modules/demo/index.js",
    "config/credentials.js",
    ".env",
    "src/test.js",
    "tests/files.ts",
  ])
    tree.push({ type: "blob", size: 100, path });
  const selected = select(tree);
  assert.equal(selected.files.length, 48);
  assert.ok(selected.files.includes("server/index.js"));
  assert.ok(selected.files.includes("convex/studio.js"));
  assert.ok(
    !selected.files.some((n) => /test|node_modules|credentials|\.env/.test(n)),
  );
});
test("Live scan pins matching commits, tracks unavailable files, and summarizes without sending source", async (t) => {
  const sha = "a".repeat(40);
  const files = {
    "package.json": '{"dependencies":{"convex":"1"}}',
    "src/app.js":
      'const sentinel = "local-only";\ncall("action", "team:ask", {})',
    "convex/team.js": 'ctx.db.query("studios")',
    "convex/failed.js": null,
  };
  mockFetch(t, async (url) => {
    if (url.includes("/commits?"))
      return Response.json([{ sha, commit: { tree: { sha: "tree-id" } } }]);
    if (url.includes("/git/trees/"))
      return Response.json({
        sha: "tree-id",
        tree: Object.keys(files).map((path) => ({
          path,
          type: "blob",
          size: 60,
        })),
      });
    const name = url.split(sha + "/")[1];
    if (!files[name]) return new Response("", { status: 404 });
    return new Response(files[name]);
  });
  const history = [];
  const s = await scan("example/repo", new AbortController().signal, (state) =>
    history.push(state.loaded.length),
  );
  assert.equal(s.ref, sha);
  assert.ok(history.includes(1));
  assert.deepEqual(s.failed, ["convex/failed.js"]);
  assert.equal(s.report.rows.length, 2);
  assert.ok(s.report.modules[0].target.includes("ask"));
  assert.ok(!JSON.stringify(summaries(s)).includes("local-only"));
});
