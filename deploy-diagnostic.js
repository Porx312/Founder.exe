// Fixed labels only. Never copy provider output, identifiers or credentials to dist.
const causes = [
  ["integration", /minting a vercel token|exchanging the vercel token/i],
  [
    "credential",
    /unauthori[sz]ed|invalid(deploy|admin|access|auth)|invalid (?:deployment |deploy |admin )?key|\b401\b|invalid token|malformed.*key|could not authenticate|failed to authenticate|deploy key.*(?:expired|revoked|invalid)|access token is not valid/i,
  ],
  [
    "permission",
    /403 forbidden|permission denied|not allowed to|does not have access/i,
  ],
  [
    "target",
    /deployment.*not found|deploymentnotfound|404 not found|projectnotfound/i,
  ],
  [
    "node-package",
    /cannot find (?:module|package)|err_module_not_found|could not resolve|not exported by/i,
  ],
  [
    "node-runtime",
    /require is not defined|dynamic require|not a function|ReferenceError|ERR_REQUIRE_ESM|SyntaxError|TypeError: (?!fetch)/i,
  ],
  [
    "dependencies",
    /npm (?:err!|error)|external packages|external dependencies|install dependencies|package manager/i,
  ],
  [
    "bundle-size",
    /too large|too big|exceeds.*limit|exceeded.*size|size limit/i,
  ],
  [
    "analysis",
    /failed to analyze|invalidmodules|failed to import|couldn't analyze|invalid config/i,
  ],
  ["network", /fetch failed|ECONN|ENOTFOUND|timed out/i],
  ["schema", /schema validation failed|schema was overwritten|invalid schema/i],
  ["verification", /non-interactive|cannot prompt|confirmation required/i],
  ["frontend", /build:web['"]? failed|vite build failed/i],
  [
    "configuration",
    /no convex_deployment|missing environment variable|not logged in|CONVEX_DEPLOY_KEY/i,
  ],
];
export function diagnose(log) {
  const clean = log.replace(/\x1b\[[0-9;]*m/g, "");
  const cause =
    causes.find(([, pattern]) => pattern.test(clean))?.[0] ?? "unknown";
  const stages = [
    ["finalize", /finalizing push/i],
    ["schema", /pushing code to|checking schema/i],
    ["upload", /uploading functions|start_push/i],
    ["bundle", /bundling|generating server code|typechecking/i],
    ["web", /vite v\d|build:web/i],
    ["setup", /deploying to/i],
  ];
  const stage =
    stages.find(([, pattern]) => pattern.test(clean))?.[0] ?? "init";
  return stage + "-" + cause;
}
