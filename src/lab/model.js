export const kinds = {
  users: [
    "Clients",
    5000,
    2,
    "#485cf2",
    "Traffic enters here. Multiple sources split the total equally.",
  ],
  lb: [
    "Load balancer",
    7000,
    3,
    "#8a52ec",
    "Divides traffic among healthy targets and skips offline replicas.",
  ],
  api: [
    "Node.js API",
    1200,
    12,
    "#169968",
    "Handles requests up to capacity. Extra requests fail immediately.",
  ],
  worker: [
    "Worker",
    600,
    24,
    "#b86431",
    "Synchronous processing. Each job adds processing time.",
  ],
  cache: [
    "Redis",
    5500,
    2,
    "#e44950",
    "Serves cache hits locally. Misses continue downstream. Offline caches fail open.",
  ],
  db: [
    "PostgreSQL",
    700,
    22,
    "#2775bf",
    "Completes reads up to capacity. Overloaded reads fail.",
  ],
  store: [
    "Object storage",
    2500,
    35,
    "#d98d14",
    "Completes file requests with a fixed base latency.",
  ],
  edge: [
    "CDN",
    9000,
    5,
    "#0797ad",
    "Edge cache. Sends only misses to the origin.",
  ],
};
export const cache = (k) => k === "cache" || k === "edge";
export const sink = (k) => k === "db" || k === "store";
export const node = (k, id, x, y, name = kinds[k][0]) => ({
  id,
  k,
  x,
  y,
  name,
  cap: kinds[k][1],
  up: true,
  hit: k === "edge" ? 85 : 70,
});
export const samples = [
  "ProjectD · Live leaderboard",
  "Simple API",
  "Media delivery",
  "Blank canvas",
];
export function sample(index = 0) {
  const sets = [
    [
      [
        ["users", 90, 220],
        ["lb", 310, 220],
        ["api", 540, 94, "API 01"],
        ["api", 540, 346, "API 02"],
        ["cache", 770, 220],
        ["db", 990, 220],
      ],
      [
        [1, 2],
        [2, 3],
        [2, 4],
        [3, 5],
        [4, 5],
        [5, 6],
      ],
      1800,
    ],
    [
      [
        ["users", 100, 200],
        ["api", 360, 200],
        ["db", 620, 200],
      ],
      [
        [1, 2],
        [2, 3],
      ],
      900,
    ],
    [
      [
        ["users", 100, 200],
        ["edge", 360, 200],
        ["store", 620, 200],
      ],
      [
        [1, 2],
        [2, 3],
      ],
      4000,
    ],
    [[], [], 500],
  ];
  const [rows, edges, rps] = sets[index];
  return {
    title: samples[index],
    rps,
    nodes: rows.map(([k, x, y, n], i) => node(k, i + 1, x, y, n)),
    edges: edges.map((e) => [...e]),
  };
}
function ordered(g) {
  const remaining = new Set(g.nodes.map((n) => n.id)),
    list = [];
  while (remaining.size) {
    const next = g.nodes.find(
      (n) =>
        remaining.has(n.id) &&
        !g.edges.some(([a, b]) => b === n.id && remaining.has(a)),
    );
    if (!next) return null;
    list.push(next);
    remaining.delete(next.id);
  }
  return list;
}
export function canLink(g, a, b) {
  const src = g.nodes.find((n) => n.id === a),
    dest = g.nodes.find((n) => n.id === b);
  return !!(
    src &&
    dest &&
    a !== b &&
    !sink(src.k) &&
    dest.k !== "users" &&
    !g.edges.some((e) => e[0] === a && e[1] === b) &&
    ordered({ ...g, edges: [...g.edges, [a, b]] })
  );
}
export function valid(g) {
  const int = (v, l, h) => Number.isInteger(v) && v >= l && v <= h;
  if (
    !g ||
    typeof g.title !== "string" ||
    g.title.length > 60 ||
    !int(g.rps, 0, 10000) ||
    !Array.isArray(g.nodes) ||
    !Array.isArray(g.edges) ||
    g.nodes.length > 32 ||
    g.edges.length > 80
  )
    return false;
  const ids = new Map();
  for (const n of g.nodes) {
    if (
      !n ||
      !Object.hasOwn(kinds, n.k) ||
      typeof n.k !== "string" ||
      !int(n.id, 1, 1e8) ||
      ids.has(n.id) ||
      typeof n.name !== "string" ||
      n.name.length > 26 ||
      !int(n.cap, 1, 100000) ||
      !int(n.hit, 0, 100) ||
      typeof n.up !== "boolean" ||
      ![n.x, n.y].every((x) => Number.isFinite(x) && Math.abs(x) <= 100000)
    )
      return false;
    ids.set(n.id, n);
  }
  return (
    g.edges.every(
      (e, i) =>
        Array.isArray(e) &&
        e.length === 2 &&
        e.every((id) => ids.has(id)) &&
        !sink(ids.get(e[0]).k) &&
        ids.get(e[1]).k !== "users" &&
        g.edges.findIndex((a) => String(a) === String(e)) === i,
    ) && !!ordered(g)
  );
}
export function simulate(g, rate = g.rps) {
  const order = ordered(g);
  if (!order) throw Error("Loop in topology");
  const stats = {},
    flows = {},
    sources = order.filter((n) => n.k === "users").length;
  let ok = 0,
    ms = 0;
  for (const n of order)
    stats[n.id] = {
      in: n.k === "users" ? rate / sources : 0,
      time: 0,
      loss: 0,
      util: 0,
      hit: 0,
    };
  for (const n of order) {
    const s = stats[n.id],
      amount = s.in,
      bypass = !n.up && cache(n.k);
    const served = bypass ? amount : n.up ? Math.min(amount, n.cap) : 0;
    s.util = n.up ? amount / n.cap : 0;
    const t =
      (amount ? s.time / amount : 0) +
      (bypass ? 6 : kinds[n.k][2] * (1 + Math.min(s.util, 1) ** 4 * 3));
    const completed = sink(n.k)
      ? served
      : cache(n.k) && n.up
        ? (served * n.hit) / 100
        : 0;
    if (cache(n.k)) s.hit = completed;
    ok += completed;
    ms += completed * t;
    s.loss = amount - served;
    const targets = g.edges.filter(
      ([a, b]) =>
        a === n.id && (n.k !== "lb" || g.nodes.find((x) => x.id === b).up),
    );
    if (!targets.length) s.loss += served - completed;
    for (const [, id] of targets) {
      const flow = (served - completed) / targets.length;
      flows[[n.id, id]] = flow;
      stats[id].in += flow;
      stats[id].time += flow * t;
    }
  }
  const input = sources ? rate : 0;
  return {
    stats,
    flows,
    input,
    ok,
    failed: Math.max(0, input - ok),
    error: input ? Math.max(0, 100 * (1 - ok / input)) : 0,
    latency: ok ? ms / ok : 0,
  };
}
export function diagnosis(g, r) {
  if (!r.input)
    return "Add a Clients node and set a traffic rate to start the simulation.";
  const worst = g.nodes
    .slice()
    .sort((a, b) => r.stats[b.id].loss - r.stats[a.id].loss)[0];
  const loss = r.stats[worst.id].loss;
  if (loss > 0.01) {
    const reason = !worst.up
      ? "is offline. Restore the service or route around it."
      : r.stats[worst.id].util > 1
        ? "is overloaded. Increase capacity or reduce upstream traffic."
        : "has no usable route. Connect a healthy downstream service.";
    return (
      worst.name +
      " " +
      reason +
      " About " +
      Math.round(loss) +
      " requests/s fail here."
    );
  }
  return "All requests served. Try taking a replica offline, then compare the error rate after recovery.";
}

// Compile only known visual components. Generated text never runs as code.
export function plan(text) {
  const spec = JSON.parse(
    text
      .trim()
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/, ""),
  );
  const { rps, tiers } = spec;
  if (!Array.isArray(tiers) || tiers.length < 2 || tiers.length > 8)
    throw Error("Invalid tiers");
  const g = { title: "Architect draft", rps, nodes: [], edges: [] };
  let prior = [];
  for (const [i, tier] of tiers.entries()) {
    if (!Array.isArray(tier) || !tier.length || tier.length > 4)
      throw Error("Invalid tier");
    const next = [];
    for (const [j, k] of tier.entries()) {
      if (
        typeof k !== "string" ||
        !Object.hasOwn(kinds, k) ||
        (k === "users") !== (i === 0) ||
        sink(k) !== (i === tiers.length - 1)
      )
        throw Error("Invalid node");
      const id = g.nodes.length + 1;
      const n = node(
        k,
        id,
        100 + 226 * i,
        220 + 212 * (j - (tier.length - 1) / 2),
        kinds[k][0] + (tier.length > 1 ? " " + (j + 1) : ""),
      );
      for (const a of prior) g.edges.push([a, id]);
      g.nodes.push(n);
      next.push(id);
    }
    prior = next;
  }
  if (!valid(g)) throw Error("Invalid plan");
  return g;
}
