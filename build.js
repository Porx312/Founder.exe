import { execFileSync } from "node:child_process";
import { build } from "vite";
// Only deploy from a production Vercel build with the project's dedicated key.
if (process.env.VERCEL_ENV === "production" && process.env.CONVEX_DEPLOY_KEY) {
  execFileSync(
    process.execPath,
    [
      "node_modules/convex/bin/main.js",
      "deploy",
      "--cmd-url-env-var-name",
      "VITE_CONVEX_URL",
      "--cmd",
      "vite build",
    ],
    { stdio: "inherit" },
  );
} else await build();
