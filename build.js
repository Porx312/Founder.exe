import { spawnSync } from "node:child_process";
import { deployment } from "./deploy-env.js";
import { build } from "vite";
import { rmSync, readFileSync, writeFileSync } from "node:fs";

import { diagnose } from "./deploy-diagnostic.js";
async function publish() {
  let diagnostic;
  const config = deployment(process.env);
  if (config) {
    console.info("Convex deployment via " + config.mode);
    // Convex injects the public client URL into this child process.
    const result = spawnSync(
      process.execPath,
      [
        "node_modules/convex/bin/main.js",
        "deploy",
        "--cmd-url-env-var-name",
        "VITE_CONVEX_URL",
        "--cmd",
        "npm run build:web",
      ],
      {
        stdio: ["ignore", "pipe", "pipe"],
        encoding: "utf8",
        maxBuffer: 8 * 1024 * 1024,
        env: config.child,
      },
    );
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    if (result.status === 0) return;
    diagnostic = diagnose([result.stdout, result.stderr].join("\n"));
    console.warn("Founder build diagnostic:", diagnostic);
    if (config.mode === "Vercel integration")
      console.warn(
        "Check the attached Convex resource or set FOUNDER_CONVEX_DEPLOY_KEY in Vercel Production.",
      );
    console.warn(
      "Convex deployment failed. Publishing the standalone game without cloud actions.",
    );
    rmSync("dist", { recursive: true, force: true });
    process.env.FOUNDER_OFFLINE = "1";
  }
  await build();
  if (config) {
    const mode =
      config.mode === "Vercel integration" ? "integration" : "deploy";
    const html = readFileSync("dist/index.html", "utf8");
    writeFileSync(
      "dist/index.html",
      html.replace(
        "<head>",
        `<head><meta name="founder-runtime" content="local-fallback-${mode}-${diagnostic}">`,
      ),
    );
  }
}
await publish();
