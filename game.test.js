import { test } from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "./convex/schema.js";
import { move, initial } from "./src/game.js";
test("a hire gets one task each day", () => {
  const s = move(move(initial(), "hire", 0), "work", 0);
  assert.equal(move(s, "work", 0).build, 1);
  assert.equal(move(s, "launch").sent, false);
  assert.equal(move(s, "next").cash, 9250);
});
test("unfunded payroll ends the run", () => {
  let s = initial();
  for (let i = 0; i < 3; i++) s = move(s, "hire", i);
  for (let i = 0; i < 7; i++) s = move(s, "next");
  assert.equal(s.end, "Bankrupt");
});
test("Convex restricts and restores saved runs", async () => {
  process.env.PREVIEW_CODE = "test-only";
  const t = convexTest(schema, {
    "./_generated/api.js": () => ({}),
    "./studio.js": () => import("./convex/studio.js"),
  });
  const who = { studio: crypto.randomUUID(), code: "test-only" };
  await assert.rejects(t.query("studio:load", { ...who, code: "bad" }));
  for (let i = 0; i < 2; i++) {
    const snapshot = JSON.stringify({ ...initial(), cash: 9000 + i });
    await t.mutation("studio:save", { ...who, snapshot });
    assert.equal(await t.query("studio:load", who), snapshot);
  }
});
