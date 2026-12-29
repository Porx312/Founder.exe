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
