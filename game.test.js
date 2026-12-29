import { test } from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "./convex/schema.js";
import { move, initial, upgrade, eventFor, forecast } from "./src/game.js";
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
import { productPage, template } from "./src/product.js";
import { auditScript } from "./convex/checks.js";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("export escapes player input and rejects unsafe email", () => {
  const html = productPage({
    ...template,
    name: "<script>1</script>",
    email: '" onclick="x',
  });
  assert(!html.includes("<script>"));
  assert(!html.includes("mailto:"));
  assert(html.includes("&lt;script&gt;"));
});
test("sandbox script checks a real export locally", () => {
  const cwd = mkdtempSync(join(tmpdir(), "founder-"));
  try {
    for (const email of ["", "hello@example.org"]) {
      writeFileSync(
        join(cwd, "product.html"),
        productPage({ ...template, email }),
      );
      const result = JSON.parse(
        execFileSync("python3", ["-c", auditScript], { cwd }),
      );
      assert.equal(result["Contact link"], !!email);
      assert.equal(Object.values(result).filter(Boolean).length, email ? 6 : 5);
    }
  } finally {
    rmSync(cwd, { recursive: true });
  }
});
test("capabilities reveal booleans only", async () => {
  const t = convexTest(schema, {
    "./_generated/api.js": () => ({}),
    "./studio.js": () => import("./convex/studio.js"),
  });
  const keys = await t.query("studio:capabilities", {});
  assert.equal(Object.keys(keys).length, 6);
  assert(Object.values(keys).every((v) => typeof v === "boolean"));
});

import { deployment } from "./deploy-env.js";
const oidc = {
  VERCEL_ENV: "production",
  VERCEL_OIDC_TOKEN: "test",
  CONVEX_DEPLOY_CONFIG: "test",
  CONVEX_DEPLOY_KEY: "<ignore_deploy_key>",
};
test("deployment skips OIDC only for an explicit production key", () => {
  const env = { ...oidc, CONVEX_DEPLOY_KEY: "prod:sample-1|test" };
  const { child } = deployment(env);
  assert.equal(child.CONVEX_DEPLOY_CONFIG, undefined);
  assert.equal(child.CONVEX_DEPLOY_KEY, env.CONVEX_DEPLOY_KEY);
  assert.equal(env.CONVEX_DEPLOY_CONFIG, "test");
  assert.equal(deployment(oidc).child.CONVEX_DEPLOY_CONFIG, "test");
  assert.equal(
    deployment({ ...oidc, FOUNDER_CONVEX_DEPLOY_KEY: "prod:other-1|test" })
      .child.CONVEX_DEPLOY_KEY,
    "prod:other-1|test",
  );
});
test("no production push from previews or using a development key", () => {
  assert.equal(deployment({ ...oidc, VERCEL_ENV: "preview" }), null);
  assert.equal(
    deployment({
      VERCEL_ENV: "production",
      CONVEX_DEPLOY_KEY: "dev:sample-1|test",
    }),
    null,
  );
});

import { diagnose } from "./deploy-diagnostic.js";
test("failure markers are fixed labels only", () => {
  assert.equal(
    diagnose("HTTP 404 Minting a Vercel token for convex failed"),
    "init-integration",
  );
  assert.equal(
    diagnose(
      "npm warn install-scripts\nUploading functions to Convex...\n401 Unauthorized",
    ),
    "upload-credential",
  );
  assert.equal(
    diagnose("npm warn Unknown env config cache-dir"),
    "init-unknown",
  );
  assert.equal(
    diagnose(
      "Uploading functions to Convex... Cannot find module foo, private text",
    ),
    "upload-node-package",
  );
});

import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
test("build forwards production environment to the actual subprocess", () => {
  const cwd = mkdtempSync(join(tmpdir(), "founder-build-"));
  try {
    const cli = join(cwd, "node_modules/convex/bin");
    mkdirSync(cli, { recursive: true });
    writeFileSync(
      join(cli, "main.js"),
      `
 const env=process.env
 if (env.CONVEX_DEPLOY_CONFIG || env.CONVEX_DEPLOY_KEY!=="prod:sample-1|test") process.exit(1)
 console.log("child environment verified")
 `,
    );
    const out = execFileSync(process.execPath, [resolve("build.js")], {
      cwd,
      encoding: "utf8",
      env: { ...oidc, FOUNDER_CONVEX_DEPLOY_KEY: "prod:sample-1|test" },
    });
    assert.match(out, /child environment verified/);
  } finally {
    rmSync(cwd, { recursive: true });
  }
});

test("team calls Gemini through Mastra, without a real key or external calls", async (t) => {
  const db = convexTest(schema, {
    "./_generated/api.js": () => ({}),
    "./quota.js": () => import("./convex/quota.js"),
    "./team.js": () => import("./convex/team.js"),
    "./studio.js": () => import("./convex/studio.js"),
  });
  const who = { studio: crypto.randomUUID(), code: "test-only" };
  process.env.PREVIEW_CODE = who.code;
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = "mock-only";
  delete process.env.SUPERMEMORY_API_KEY;
  assert.equal((await db.query("studio:capabilities", {})).mastra, true);
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  const fetch = (globalThis.fetch = t.mock.fn(async (u, i) => {
    const url = new URL(u);
    assert.equal(url.hostname, "generativelanguage.googleapis.com");
    assert.equal(
      url.pathname,
      "/v1beta/models/gemini-3.1-flash-lite:generateContent",
    );
    assert.equal(JSON.parse(i.body).generationConfig.maxOutputTokens, 256);
    return Response.json({
      candidates: [
        {
          index: 0,
          finishReason: "STOP",
          content: { role: "model", parts: [{ text: "Launch today" }] },
        },
      ],
      usageMetadata: {
        promptTokenCount: 2,
        candidatesTokenCount: 1,
        totalTokenCount: 3,
      },
    });
  }));
  for (const headline of [false, true]) {
    const result = await db.action("team:ask", {
      ...who,
      role: 2,
      text: "Help",
      headline,
      url: "",
      stats: "10000,1,0,0,0",
    });
    assert.equal(result, "Launch today");
  }
  assert.equal(fetch.mock.callCount(), 2);
});
test("AI quota enforces global minute, daily studio and global daily caps", async (t) => {
  let now = 86400000;
  t.mock.method(Date, "now", () => now);
  const db = convexTest(schema, {
    "./_generated/api.js": () => ({}),
    "./quota.js": () => import("./convex/quota.js"),
  });
  const use = (studio) => db.mutation("quota:reserve", { studio });
  for (let i = 0; i < 4; i++) assert.equal(await use("a"), "ok");
  assert.equal(await use("b"), "minute");
  for (let i = 0; i < 6; i++) {
    now += 60000;
    assert.equal(await use("a"), "ok");
  }
  assert.equal(await use("a"), "day");
  for (let i = 0; i < 10; i++) {
    now += 60000;
    assert.equal(await use("b"), "ok");
  }
  assert.equal(await use("c"), "day");
  now += 86400000;
  assert.equal(await use("a"), "ok");
});

test("old saves retain the launch, cash and tasks already spent", () => {
  const old = {
    day: 4,
    sent: true,
    cash: 2450,
    users: 11,
    build: 2,
    design: 1,
    staff: [4, -1, 0],
    log: [],
    end: "",
  };
  const s = upgrade(old);
  assert.deepEqual({ ...s, ...old }, s);
  assert.equal(s.bugs, 0);
  assert.equal(s.waiting, 0);
  assert.equal(move(s, "work", 0).build, 2);
  assert.equal(move(s, "next").users, 11);
});

test("fixing bugs protects paying clients before revenue is collected", () => {
  const s = {
    ...initial(),
    staff: [-1, 0, 0],
    build: 2,
    sent: true,
    users: 5,
    bugs: 3,
  };
  const fixed = move(s, "alt", 0);
  assert.equal(move(s, "next").users, 2);
  assert.equal(move(fixed, "next").users, 5);
  assert.equal(forecast(fixed).net - forecast(s).net, 300);
});

test("all six offer rotations support a full week of delegated tasks", () => {
  for (let seed = 0; seed < 6; seed++) {
    let s = { ...initial(), seed };
    for (let i = 0; i < 3; i++) s = move(s, "hire", i);
    for (let d = 1; d <= 7; d++) {
      assert.equal(Boolean(eventFor(s)), d % 2 === 0);
      if (eventFor(s)) {
        s = move(s, "choice", 1);
        assert.equal(eventFor(s), null);
        assert.deepEqual(move(s, "choice", 0), s);
      }
      s = move(s, "delegate");
      assert.deepEqual(move(s, "delegate"), s);
      if (s.build >= 2 && !s.sent) s = move(s, "launch");
      const f = forecast(s),
        c = s.cash,
        u = s.users;
      s = move(s, "next");
      assert.equal(s.cash, c + f.net);
      assert.equal(s.users, u - f.lost);
    }
    assert.equal(s.end, "You made it!");
  }
});
test("investor arrives on day three and only collects on sales", () => {
  const s = { ...initial(), day: 3, sent: true, users: 12, bugs: 2 };
  const early = initial();
  assert.deepEqual(move(early, "accept"), early);
  const funded = move(s, "accept");
  assert.equal(funded.cash, s.cash + 3000);
  assert.equal(forecast(funded).sales, 750);
  assert.deepEqual(move(funded, "accept"), funded);
  const declined = move(s, "decline");
  assert.equal(forecast(declined).sales, 1000);
  assert.deepEqual(move(declined, "accept"), declined);
  const late = move(s, "next");
  assert.deepEqual(move(late, "accept"), late);
});
test("support desk requires 10 clients and caps protection at two", () => {
  const s = { ...initial(), sent: true, users: 10, bugs: 3 };
  for (const blocked of [
    { ...s, users: 9 },
    { ...s, cash: 1400 },
    { ...s, sent: false },
  ])
    assert.deepEqual(move(blocked, "expand"), blocked);
  const withDesk = move(s, "expand");
  assert.equal(withDesk.cash, s.cash - 1400);
  assert.deepEqual(move(withDesk, "expand"), withDesk);
  assert.equal(move(withDesk, "next").users, 9);
  assert.equal(forecast({ ...withDesk, bugs: 0 }).lost, 0);
  assert.equal(upgrade(withDesk).support, true);
});
