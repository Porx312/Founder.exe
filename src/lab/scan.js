import { read, repoFiles, wanted } from "./source.js";
import { trace } from "./trace.js";

const limit = 48;
const manifest = new Set(wanted.map((s) => s.toLowerCase()));
function priority(path) {
  const name = path.split("/").pop().toLowerCase();
  if (manifest.has(name)) return name.startsWith("readme") ? 4 : 0;
  if (/^(?:dockerfile|schema\.prisma|nginx\.conf)$/i.test(name)) return 1;
  if (
    !/\.(?:[cm]?[jt]sx?|py|go|rs|java|rb|php)$/i.test(name) ||
    /\.config\.|\.min\.|\.d\.ts$|(?:^|\.)(?:spec|test|stories)\./i.test(name)
  )
    return 9;
  if (
    /(?:^|\/)(?:convex|api|routes?|services?|controllers?|workers?|backend|server)(?:\/|\.)/i.test(
      path,
    ) ||
    /^(?:app|main|index|client|server|db|redis|cache|database|storage|queue|gateway)\./.test(
      name,
    )
  )
    return 2;
  return 3;
}
export function select(tree) {
  const paths = tree
    .filter(
      (f) =>
        f.type === "blob" &&
        f.mode !== "120000" &&
        f.size <= 150000 &&
        f.path.length < 220 &&
        !/(^|\/)(\.|node_modules\/|dist\/|target\/|vendor\/|build\/|coverage\/|fixtures\/|examples?\/|tests?\/|__tests__\/|_generated\/|generated\/|out\/)|(?:secret|credential|private.key|password)/i.test(
          f.path,
        ),
    )
    .map((f) => ({ path: f.path, p: priority(f.path) }))
    .filter((f) => f.p < 9)
    .sort(
      (a, b) =>
        a.p - b.p ||
        a.path.length - b.path.length ||
        a.path.localeCompare(b.path),
    );
  return {
    eligible: paths.length,
    files: paths.slice(0, limit).map((f) => f.path),
  };
}
export async function scan(repo, signal, notify) {
  const state = {
    repo,
    ref: "HEAD",
    selected: [],
    loaded: [],
    active: new Set(),
    failed: [],
    count: 0,
    truncated: false,
    rootOnly: false,
  };
  notify(state);
  // The tree object ID isn't necessarily a commit ID. Pin raw reads only
  // when the latest commit agrees with the index we actually received.
  const head = read(
    "https://api.github.com/repos/" + repo + "/commits?per_page=1",
    signal,
    200000,
  )
    .then((text) => JSON.parse(text)[0])
    .catch(() => null);
  let tree;
  try {
    tree = JSON.parse(
      await read(
        "https://api.github.com/repos/" + repo + "/git/trees/HEAD?recursive=1",
        signal,
        6000000,
      ),
    );
    if (!Array.isArray(tree.tree)) throw Error();
  } catch {
    signal.throwIfAborted();
    state.rootOnly = true;
    notify(state);
    const files = await repoFiles(repo, signal);
    signal.throwIfAborted();
    state.selected = files.map((f) => f.name);
    state.loaded = files;
    notify(state);
    return state;
  }
  const { eligible, files } = select(tree.tree);
  state.selected = files;
  state.eligible = eligible;
  state.count = tree.tree.filter((x) => x.type === "blob").length;
  state.truncated = !!tree.truncated;
  const commit = await head;
  if (
    commit &&
    /^[a-f0-9]{40}$/.test(commit.sha) &&
    tree.sha &&
    (commit.sha === tree.sha || commit.commit?.tree?.sha === tree.sha)
  )
    state.ref = commit.sha;
  let index = 0;
  const order = new Map(files.map((f, i) => [f, i]));
  async function worker() {
    while (index < files.length) {
      signal.throwIfAborted();
      const name = files[index++];
      state.active.add(name);
      notify(state);
      try {
        const text = await read(
          "https://raw.githubusercontent.com/" +
            repo +
            "/" +
            state.ref +
            "/" +
            name.split("/").map(encodeURIComponent).join("/"),
          signal,
          150000,
        );
        if (text.includes("\u0000")) throw Error();
        state.loaded.push({ name, text });
      } catch {
        signal.throwIfAborted();
        state.failed.push(name);
      }
      state.active.delete(name);
      notify(state);
    }
  }
  await Promise.all(Array.from({ length: Math.min(files.length, 6) }, worker));
  state.loaded.sort((a, b) => order.get(a.name) - order.get(b.name));
  signal.throwIfAborted();
  state.report = trace(state.loaded, repo, state.ref);
  notify(state);
  return state;
}
// Send only dependency names and derived relationships to optional AI.
export function summaries(state) {
  if (state.rootOnly) return state.loaded;
  return state.loaded.flatMap(({ name, text }) => {
    const base = name.split("/").pop();
    if (!manifest.has(base.toLowerCase())) return [];
    if (base === "package.json") {
      try {
        const p = JSON.parse(text);
        text = Object.keys({
          ...p.dependencies,
          ...p.optionalDependencies,
          ...p.peerDependencies,
        }).join("\n");
      } catch {
        return [];
      }
    } else if (/\.ya?ml$/.test(name))
      text = text
        .split("\n")
        .filter((l) => /^\s*(image:\s*\S+|[\w-]+:\s*$)/.test(l))
        .join("\n");
    else if (!/^readme/i.test(base))
      text = text
        .split("\n")
        .map((line) => line.match(/^\s*([a-z0-9_.-]+)/i)?.[1])
        .filter(Boolean)
        .join("\n");
    return [{ name: /^readme/i.test(base) ? base : name, text }];
  });
}
