export const cloud = !!import.meta.env.VITE_CONVEX_URL;
export const ready = () => cloud && !!sessionStorage.code;
if (import.meta.env.VITE_SENTRY_DSN)
  import("@sentry/browser").then((s) =>
    s.init({ dsn: import.meta.env.VITE_SENTRY_DSN, sendDefaultPii: false }),
  );
export async function call(method, name, args) {
  const { ConvexHttpClient } = await import("convex/browser");
  const client = new ConvexHttpClient(import.meta.env.VITE_CONVEX_URL);
  if (!localStorage.studioId) localStorage.studioId = crypto.randomUUID();
  return client[method](name, {
    ...args,
    studio: localStorage.studioId,
    code: sessionStorage.code,
  });
}
export const save = (s) =>
  call("mutation", "studio:save", { snapshot: JSON.stringify(s) });
export const brief = (role, text, url, s, headline = false) =>
  call("action", "team:ask", {
    role,
    headline,
    text,
    url,
    stats: [
      s.cash,
      s.day,
      s.users,
      s.build,
      s.design,
      s.bugs,
      s.waiting,
      Number(s.sent),
      Number(s.support),
      Number(s.funding === "accepted"),
    ].join(", "),
  });
export async function voice() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  try {
    const recorder = new MediaRecorder(stream),
      chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    await new Promise((resolve, reject) => {
      recorder.onstop = resolve;
      recorder.onerror = reject;
      recorder.start();
      setTimeout(() => recorder.stop(), 6000);
    });
    stream.getTracks().forEach((t) => t.stop());
    return await call("action", "team:voice", {
      audio: await new Blob(chunks).arrayBuffer(),
    });
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}
export const restore = () => call("query", "studio:load", {});
export async function capabilities() {
  if (!cloud) return {};
  const { ConvexHttpClient } = await import("convex/browser");
  return new ConvexHttpClient(import.meta.env.VITE_CONVEX_URL).query(
    "studio:capabilities",
    {},
  );
}
export const audit = (html) => call("action", "checks:audit", { html });
