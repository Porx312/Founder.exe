import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  // Only forward public client configuration. Never expose a deployment token.
  const convex = [
    env.VITE_CONVEX_URL,
    env.NEXT_PUBLIC_CONVEX_URL,
    env.CONVEX_URL,
  ].find(
    (x) =>
      /^https:\/\/[\w-]+\.convex\.cloud\/?$/.test(x || "") ||
      /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(x || ""),
  );
  const sentry = [
    env.VITE_SENTRY_DSN,
    env.NEXT_PUBLIC_SENTRY_DSN,
    env.PUBLIC_SENTRY_DSN,
    env.SENTRY_DSN,
  ].find((x) => /^https:\/\/[\w-]+@[\w.-]+\/\d+$/.test(x || ""));
  return {
    base: "./",
    build: {
      rollupOptions: {
        input: process.env.FOUNDER_SINGLE
          ? ["index.html"]
          : ["index.html", "stacklab.html", "judges.html"],
      },
      assetsInlineLimit: 10000000,
    },
    define: {
      "import.meta.env.VITE_CONVEX_URL": JSON.stringify(
        process.env.FOUNDER_OFFLINE ? "" : convex || "",
      ),
      "import.meta.env.VITE_SENTRY_DSN": JSON.stringify(sentry || ""),
    },
  };
});
