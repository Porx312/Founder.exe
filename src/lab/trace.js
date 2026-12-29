import { canLink, node, sink, valid } from "./model.js";
const sdk = [
  [
    /^(?:ioredis|redis|@redis\/client|redis-py|redis.asyncio|github.com\/redis\/go-redis.*)$/,
    "Redis",
    "cache",
  ],
  [
    /^(?:pg|postgres|psycopg2?|asyncpg|psycopg|@neondatabase\/serverless|github.com\/lib\/pq)$/,
    "PostgreSQL",
    "db",
  ],
  [/^(?:mongodb|mongoose|pymongo|motor.motor_asyncio)$/, "MongoDB", "db"],
  [/^(?:mysql2?(?:\/promise)?|pymysql|mysql.connector)$/, "MySQL", "db"],
  [/^(?:better-sqlite3|sqlite3|sqlite)$/, "SQLite", "db"],
  [/^(?:@supabase\/supabase-js|supabase)$/, "Supabase", "db"],
  [/^(?:convex\/(?:browser|react|nextjs)|convex.react)$/, "Convex", "api"],
  [
    /^(?:@aws-sdk\/client-s3|@google-cloud\/storage|minio)$/,
    "Object storage",
    "store",
  ],
  [/^(?:bullmq|celery|kafkajs|amqplib)$/, "Job queue", "worker"],
  [/^@daytona\/sdk$/, "Daytona", "store"],
  [/^@mastra\/core(?:\/agent)?$/, "Mastra", "worker"],
  [/^@sentry\//, "Sentry", "store"],
  [
    /^(?:@google\/genai|@google\/generative-ai|google.generativeai)$/,
    "Gemini",
    "store",
  ],
  [/^(?:stripe|@stripe\/stripe-js)$/, "Stripe", "store"],
  [/^openai$/, "OpenAI", "store"],
  [/^@mendable\/firecrawl-js$/, "Firecrawl", "store"],
  [/^assemblyai$/, "AssemblyAI", "store"],
  [/^supermemory$/, "Supermemory", "store"],
];
const providers = {
  "api.assemblyai.com": "AssemblyAI",
  "api.firecrawl.dev": "Firecrawl",
  "api.supermemory.ai": "Supermemory",
  "generativelanguage.googleapis.com": "Gemini",
  "api.stripe.com": "Stripe",
  "api.openai.com": "OpenAI",
};
function group(path) {
  if (/(^|\/)convex\//.test(path)) return "Convex";
  const part = path.match(/(?:^|\/)(?:apps|services|packages)\/([^/]+)\//);
  if (part) return part[1].slice(0, 25);
  if (/(^|\/)(?:workers?|jobs)\//.test(path)) return "Worker";
  if (
    /(^|\/)(?:backend|server|api|routes|controllers)\//.test(path) ||
    /^(server\.|main\.py|app\.py)/.test(path)
  )
    return "Backend";
  return "Web app";
}
function relative(file, ref, index) {
  const dir = file.split("/").slice(0, -1);
  for (const p of ref.split("/")) {
    if (p === "..") dir.pop();
    else if (p && p !== ".") dir.push(p);
  }
  const stem = dir.join("/").replace(/\.[cm]?[jt]sx?$/, "");
  return index.get(stem) || index.get(stem + "/index");
}
function compose(text, file, connect) {
  const list = new Map();
  let start = false,
    indent = 0,
    current,
    dep = -1;
  text.split("\n").forEach((raw, i) => {
    const line = raw.split("#")[0].trimEnd(),
      pad = line.search(/\S/);
    if (!line) return;
    if (!pad) {
      start = /^services:/.test(line);
      indent = 0;
      current = null;
      return;
    }
    if (!start) return;
    if (!indent) indent = pad;
    const entry = line.trim().match(/^([\w.-]+):$/);
    if (indent === pad) {
      current = entry ? { name: entry[1], image: "", deps: [] } : null;
      if (current) list.set(current.name, current);
      dep = -1;
      return;
    }
    if (!current) return;
    if (pad <= dep) dep = -1;
    if (/^\s*image:/.test(line)) current.image = line;
    if (/^\s*depends_on:/.test(line)) {
      dep = pad;
      for (const d of line.split("[")[1]?.split("]")[0].split(",") || [])
        current.deps.push([d.trim().replace(/["']/g, ""), i + 1]);
    } else if (dep !== -1) {
      const dest = line.trim().match(/^(?:-\s+)?([\w.-]+):?$/);
      if (dest) current.deps.push([dest[1], i + 1]);
    }
  });
  function type(s) {
    const v = s.name + " " + s.image;
    return /redis|memcached/i.test(v)
      ? "cache"
      : /postgres|mongo|mariadb|mysql|\bdb\b/i.test(v)
        ? "db"
        : /nginx|traefik|haproxy/i.test(v)
          ? "lb"
          : /worker|queue|celery/i.test(v)
            ? "worker"
            : "api";
  }
  for (const s of list.values())
    for (const [target, line] of s.deps)
      if (list.has(target))
        connect(
          s.name,
          target,
          type(list.get(target)),
          file,
          line,
          "Compose dependency",
          type(s),
        );
}
export function trace(files, repo, ref) {
  const connections = new Map(),
    types = new Map(),
    modules = [],
    paths = new Map(),
    routes = new Map(),
    requests = [],
    allNames = new Set(files.map((f) => f.name));
  const connect = (
    a,
    b,
    k,
    file,
    line,
    reason,
    origin = a === "Worker" ? "worker" : "api",
  ) => {
    if (!a || !b || a === b) return;
    const key = a + "\n" + b;
    if (!types.has(a)) types.set(a, origin);
    types.set(b, k);
    const row = connections.get(key) || { a, b, refs: [] };
    if (
      !row.refs.some((r) => r.file === file && r.line === line) &&
      row.refs.length < 5
    )
      row.refs.push({ file, line, reason });
    connections.set(key, row);
  };
  for (const f of files)
    paths.set(f.name.replace(/\.[cm]?[jt]sx?$/, ""), f.name);
  for (const { name: file, text } of files) {
    if (/compose[^/]*\.ya?ml$/i.test(file)) {
      compose(text, file, connect);
      continue;
    }
    if (!/\.(?:[cm]?[jt]sx?|py|go|rs|java|rb|php|prisma|conf)$/i.test(file))
      continue;
    const owner = group(file);
    let block = false;
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i].trim(),
        line = i + 1;
      if (raw.startsWith("/*")) block = true;
      if (block) {
        if (raw.includes("*/")) block = false;
        continue;
      }
      if (!raw || raw.length > 1500 || /^(?:#|\/\/|\*)/.test(raw)) continue;
      const spec =
        raw.match(
          /(?:\bfrom\s+|\bimport\s*(?:\(\s*)?|\brequire\(\s*)["']([^"']+)["']/,
        )?.[1] || raw.match(/^(?:from|import)\s+([\w.]+)/)?.[1];
      if (spec?.startsWith(".")) {
        const target = relative(file, spec, paths);
        if (target && target !== file) {
          modules.push({ file, line, target });
          if (group(target) !== owner)
            connect(
              owner,
              group(target),
              "api",
              file,
              line,
              "Cross-module import",
            );
        }
      } else if (spec) {
        const match = sdk.find(([re]) => re.test(spec));
        if (match)
          connect(owner, match[1], match[2], file, line, "SDK · " + spec);
      }
      const rpc = raw.match(
        /(?:\bcall\(\s*["'](?:mutation|query|action)["']\s*,|\.(?:query|mutation|action)\()\s*["']([\w/]+):(\w+)["']/,
      );
      if (rpc) {
        const target = ["js", "ts"]
          .map((ext) => "convex/" + rpc[1] + "." + ext)
          .find((n) => allNames.has(n));
        if (target) {
          modules.push({ file, line, target: target + " · " + rpc[2] });
          connect(
            owner,
            "Convex",
            "api",
            file,
            line,
            "RPC · " + rpc[1] + ":" + rpc[2],
          );
        }
      }
      if (
        owner === "Convex" &&
        /["']google\/gemini-[a-zA-Z0-9._-]+["']/.test(raw)
      )
        connect(owner, "Gemini", "store", file, line, "Model configuration");
      if (owner === "Convex" && /\bctx\s*\.\s*db\b/.test(raw))
        connect(owner, "Convex DB", "db", file, line, "ctx.db");
      if (
        /\bnew (?:ConvexClient|ConvexHttpClient|ConvexReactClient)\(/.test(raw)
      )
        connect(owner, "Convex", "api", file, line, "Convex client");
      if (/\b(?:new Redis|createClient)\(/.test(raw) && /redis/i.test(raw))
        connect(owner, "Redis", "cache", file, line, "Redis client");
      if (
        /\bprovider\s*=\s*["'](?:postgresql|mysql|sqlite|mongodb)["']/.test(raw)
      ) {
        const db = raw.split(/["']/)[1];
        connect("Backend", db, "db", file, line, "Prisma provider");
      }
      const endpoint = raw.match(
        /(?:app|router|server)\.(?:get|post|put|delete|patch)\(\s*["']([^"']+)/i,
      )?.[1];
      if (endpoint) routes.set(endpoint, { file, line, owner });
      const call = raw.match(
        /\b(?:fetch|axios(?:\.(?:get|post|put|patch|delete))?|requests\.(?:get|post))\(\s*["'`]([^"'`\s?$]+)/,
      )?.[1];
      if (call?.startsWith("/"))
        requests.push({ file, line, owner, path: call });
      const host = raw.match(/["'`]https:\/\/([\w.-]+)[/"'`]/)?.[1];
      if (
        host &&
        Object.hasOwn(providers, host) &&
        !raw.startsWith('"http') &&
        !raw.startsWith("'http")
      )
        connect(owner, providers[host], "store", file, line, "Provider URL");
      if (
        host &&
        Object.hasOwn(providers, host) &&
        /\b(?:request|fetch)\s*\(\s*$/.test(lines[i - 1] || "")
      )
        connect(owner, providers[host], "store", file, line, "Provider URL");
      if (
        call?.startsWith("https://") &&
        host &&
        !Object.hasOwn(providers, host)
      )
        connect(owner, host, "store", file, line, "HTTP request");
      if (/\bctx\.(?:runMutation|runQuery|runAction)\(/.test(raw)) {
        const fn = raw.match(/["'](\w+):\w+["']/)?.[1];
        const target = ["js", "ts"]
          .map((ext) => "convex/" + fn + "." + ext)
          .find((n) => allNames.has(n));
        if (target) modules.push({ file, line, target });
      }
    }
  }
  for (const r of requests) {
    const match = routes.get(r.path);
    if (match) {
      connect(r.owner, match.owner, "api", r.file, r.line, "HTTP request");
      connect(
        r.owner,
        match.owner,
        "api",
        match.file,
        match.line,
        "Route definition",
      );
      modules.push({ file: r.file, line: r.line, target: match.file });
    }
  }
  const rows = [...connections.values()].slice(0, 80);
  modules.length = Math.min(500, modules.length);
  return { rows, modules, types, repo, ref };
}

// A dependency is not necessarily on the path of a read. Keep optional
// providers in the source map without distributing simulated reads to them.
export function architecture(report, title) {
  const { rows, types } = report;
  const core = rows.filter(
    ({ a, b }) =>
      ![
        "Mastra",
        "Daytona",
        "AssemblyAI",
        "Sentry",
        "Stripe",
        "OpenAI",
        "Gemini",
        "Firecrawl",
        "Supermemory",
        "Job queue",
      ].includes(b) && !sink(types.get(a)),
  );
  if (!core.length) return null;
  const graph = {
    title,
    rps: 500,
    nodes: [node("users", 1, 100, 220)],
    edges: [],
  };
  const names = new Map(),
    proof = {};
  function add(label) {
    if (!names.has(label)) {
      const n = node(
        types.get(label),
        graph.nodes.length + 1,
        0,
        0,
        label.slice(0, 26),
      );
      graph.nodes.push(n);
      names.set(label, n.id);
    }
    return names.get(label);
  }
  for (const row of core) {
    if (graph.nodes.length > 25 || graph.edges.length >= 46) break;
    const a = add(row.a),
      b = add(row.b);
    if (canLink(graph, a, b)) {
      graph.edges.push([a, b]);
      proof[[a, b]] = row.refs[0];
    }
  }
  if (!graph.edges.length) return null;
  const entries = graph.nodes.filter(
    (n) => n.id !== 1 && !graph.edges.some((e) => e[1] === n.id),
  );
  for (const n of entries) graph.edges.push([1, n.id]);
  const ends = graph.nodes.filter(
    (n) => !sink(n.k) && !graph.edges.some((e) => e[0] === n.id),
  );
  if (ends.length) {
    const extra = node(
      "store",
      graph.nodes.length + 1,
      0,
      0,
      "Origin (inferred)",
    );
    graph.nodes.push(extra);
    for (const n of ends) graph.edges.push([n.id, extra.id]);
  }
  const depth = new Map([[1, 0]]);
  for (let j = 0; j < graph.nodes.length; j++)
    for (const [a, b] of graph.edges)
      depth.set(b, Math.max(depth.get(b) || 0, (depth.get(a) || 0) + 1));
  for (const level of new Set(depth.values())) {
    const layer = graph.nodes.filter((n) => depth.get(n.id) === level);
    layer.forEach((n, j) => {
      n.x = 100 + 226 * level;
      n.y = 220 + 202 * (j - (layer.length - 1) / 2);
    });
  }
  if (!valid(graph)) return null;
  return { graph, proof };
}
