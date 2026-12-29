// Scope credential selection to the Convex CLI subprocess.
export function deployment(env) {
  if (env.VERCEL_ENV !== "production") return null;
  const key = [
    env.FOUNDER_CONVEX_DEPLOY_KEY,
    env.CONVEX_DEPLOY_KEY,
    env.CONVEX_DEPLOYMENT_TOKEN,
  ]
    .map((value) => value?.trim())
    .find((value) => /^prod:[a-z0-9-]+\|[^\s|]+$/i.test(value || ""));
  if (key) {
    const child = { ...env, CONVEX_DEPLOY_KEY: key };
    // Convex 1.52 otherwise replaces the explicit key during OIDC exchange.
    delete child.CONVEX_DEPLOY_CONFIG;
    delete child.FOUNDER_CONVEX_DEPLOY_KEY;
    return { mode: "production key", child };
  }
  if (env.CONVEX_DEPLOY_CONFIG && env.VERCEL_OIDC_TOKEN) {
    return { mode: "Vercel integration", child: { ...env } };
  }
  return null;
}
