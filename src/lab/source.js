import { plan, kinds, valid } from "./model.js";

export function parseSource(value) {
  const input = value.trim();
  if (!input || input.length > 500)
    throw Error(
      "Enter a public GitHub repository or an HTTPS documentation page.",
    );
  let url;
  try {
    url = new URL(
      /^([\w-]+\.)+[\w-]+\//.test(input) ? "https://" + input : input,
    );
  } catch {
    throw Error("Enter a complete HTTPS link.");
  }
  const host = url.hostname;
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !host.includes(".") ||
    /^[\d.]+$|\.(local|internal|localhost|test|invalid|lan)\.?$/i.test(host) ||
    url.search
  )
    throw Error(
      "Use a public HTTPS link without credentials, query parameters or a custom port.",
    );
  url.hash = "";
  if (["github.com", "www.github.com"].includes(host)) {
    const parts = url.pathname.split("/").filter(Boolean);
    if (
      parts.length < 2 ||
      !parts.slice(0, 2).every((p) => /^[\w.-]+$/.test(p)) ||
      (parts.length > 2 && !["blob", "tree"].includes(parts[2]))
    )
      throw Error(
        "Use a GitHub repository link like github.com/owner/project.",
      );
    const repo = parts[0] + "/" + parts[1].replace(/\.git$/i, "");
    if (parts.length === 2)
      return {
        repo,
        url: "https://github.com/" + repo,
        title: repo.slice(0, 60),
      };
    if (parts[2] === "tree")
      throw Error(
        "Paste the repository root to use its default branch, or link directly to a README file.",
      );
    if (
      !/\.(md|mdx|rst|txt)$/i.test(url.pathname) ||
      !/^\/[\w./-]+$/.test(url.pathname)
    )
      throw Error("Choose a Markdown document or the repository root.");
    return {
      url:
        "https://raw.githubusercontent.com/" +
        parts.filter((_, i) => i !== 2).join("/"),
      title: repo.slice(0, 60),
    };
  }
  return { url: url.href, title: host.slice(0, 60) };
}

export async function read(url, signal, limit = 250000) {
  const response = await fetch(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.any([signal, AbortSignal.timeout(14000)]),
    redirect: "error",
  });
  if (!response.ok) throw Error("Source returned " + response.status);
  const reader = response.body.getReader(),
    decoder = new TextDecoder();
  let text = "",
    bytes = 0;
  try {
    while (bytes < limit) {
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value.subarray(0, limit - bytes), {
        stream: true,
      });
      bytes += value.length;
    }
  } finally {
    await reader.cancel();
  }
  return text + decoder.decode();
}
export const wanted = [
  "package.json",
  "compose.yaml",
  "compose.yml",
  "docker-compose.yml",
  "docker-compose.yaml",
  "requirements.txt",
  "pyproject.toml",
  "go.mod",
  "Cargo.toml",
  "pom.xml",
  "README.md",
  "README.rst",
  "README",
];
export async function repoFiles(repo, signal) {
  let names;
  try {
    const list = JSON.parse(
      await read(
        "https://api.github.com/repos/" + repo + "/contents",
        signal,
        1500000,
      ),
    );
    names = list
      .filter(
        (f) =>
          f.type === "file" &&
          wanted.some((k) => k.toLowerCase() === f.name.toLowerCase()),
      )
      .map((f) => f.name);
    if (!names.length) throw Error();
  } catch {
    names = [
      "package.json",
      "README.md",
      "docker-compose.yml",
      "requirements.txt",
    ];
  }
  const files = await Promise.all(
    names.map(async (name) => {
      try {
        const text = await read(
          "https://raw.githubusercontent.com/" + repo + "/HEAD/" + name,
          signal,
        );
        if (name === "package.json") {
          const p = JSON.parse(text);
          return {
            name,
            text: Object.keys({
              ...p.dependencies,
              ...p.optionalDependencies,
              ...p.peerDependencies,
            }).join("\n"),
          };
        }
        if (/\.ya?ml$/.test(name))
          return {
            name,
            text: text
              .split("\n")
              .filter((l) => /^\s*(image:\s*\S+|[\w-]+:\s*$)/.test(l))
              .join("\n"),
          };
        return { name, text };
      } catch {
        return null;
      }
    }),
  );
  return files.filter(Boolean);
}
export async function documentation(url, signal) {
  const raw = await read(url, signal, 800000);
  // Extract text without attaching remote HTML or loading subresources.
  const text = raw
    .replace(
      /<(script|style|svg|nav|header|footer)\b[^>]*>[\s\S]*?<\/\1>/gi,
      " ",
    )
    .replace(/<[^>]{1,2048}>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) throw Error("No readable documentation.");
  return [{ name: "Documentation", text }];
}
const rules = [
  ["edge", "Cloudflare", /\bcloudflare\b/i],
  ["edge", "CDN", /\bcdn\b|\bcloudfront\b/i],
  ["lb", "Load balancer", /\b(?:haproxy|traefik|load balanc(?:er|ing))\b/i],
  ["lb", "NGINX", /\bnginx\b/i],
  ["api", "Next.js", /\bnext\.js\b|^next$/im],
  ["api", "FastAPI", /\bfastapi\b/i],
  ["api", "Django", /\bdjango\b/i],
  ["api", "Express", /\bexpress(?:\.js)?\b/i],
  ["api", "Fastify", /\bfastify\b/i],
  ["api", "NestJS", /\bnestjs\b/i],
  ["api", "Spring Boot", /\bspring[ -]boot\b/i],
  ["api", "Node.js API", /\bnode\.js\b/i],
  ["api", "Web app", /\b(react|vue|svelte|angular|vite)\b/i],
  [
    "worker",
    "Worker",
    /\b(?:celery|rq worker|bullmq|background worker|sidekiq)\b/i,
  ],
  ["cache", "Redis", /\b(?:ioredis|redis|valkey)\b/i],
  ["cache", "Memcached", /\bmemcached\b/i],
  ["db", "Convex", /\bconvex\b/i],
  ["db", "PostgreSQL", /\b(?:postgres(?:ql)?|psycopg\w*|asyncpg|pg)\b/i],
  ["db", "MySQL", /\b(?:mysql2?|mariadb|pymysql)\b/i],
  ["db", "MongoDB", /\b(?:mongodb|mongoose|pymongo)\b/i],
  ["db", "SQLite", /\bsqlite3?\b/i],
  ["db", "Supabase", /\bsupabase\b/i],
  ["store", "Object storage", /\b(?:s3|object storage|minio|cloud storage)\b/i],
];
export function evidence(files) {
  const found = {};
  for (const f of [...files].sort(
    (a, b) => Number(/^readme/i.test(a.name)) - Number(/^readme/i.test(b.name)),
  )) {
    for (const [k, name, re] of rules) {
      if (found[k]) continue;
      const hit = re.exec(f.text);
      if (hit) found[k] = { name, file: f.name, term: hit[0].slice(0, 40) };
    }
  }
  return found;
}
export function generate(title, files, answer, includeReadme = false) {
  const found = evidence(files);
  const optional = {};
  if (
    !answer &&
    Object.values(found).some((item) => !/^readme/i.test(item.file))
  ) {
    for (const [k, item] of Object.entries(found)) {
      if (/^readme/i.test(item.file)) {
        optional[k] = item;
        if (!includeReadme) delete found[k];
      }
    }
  }
  if (!answer && !Object.keys(found).length)
    throw Error(
      "No matching technologies found. Paste an architecture section or try AI analysis.",
    );
  const tiers = [["users"]];
  for (const k of ["edge", "lb", "api", "worker", "cache"])
    if (found[k]) tiers.push([k]);
  const ends = ["db", "store"].filter((k) => found[k]);
  tiers.push(ends.length ? ends : ["store"]);
  const graph = plan(answer || JSON.stringify({ tiers, rps: 500 }));
  graph.title = title.slice(0, 60);
  const counts = {};
  for (const n of graph.nodes) {
    const base =
      found[n.k]?.name ||
      (n.k === "store" && !answer ? "Origin" : kinds[n.k][0]);
    counts[n.k] = (counts[n.k] || 0) + 1;
    n.name =
      base +
      (graph.nodes.filter((m) => m.k === n.k).length > 1
        ? " " + counts[n.k]
        : "");
  }
  if (!valid(graph)) throw Error("Invalid layout");
  return { graph, found, optional };
}
