import { trace, architecture } from "./trace.js";
import { simulate } from "./model.js";
const $ = (q) => document.querySelector(q);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function fileLink({ repo, ref }, record) {
  const path = record.file.split("/").map(encodeURIComponent).join("/");
  return `<a href="https://github.com/${esc(repo)}/blob/${ref}/${path}#L${record.line}" target="_blank" rel="noopener noreferrer">${esc(record.file)}:${record.line} ↗</a>`;
}
// Lay out the evidence graph separately: code dependencies may be cyclic.
function diagram(rows) {
  if (!rows.length) return "";
  const names = [...new Set(rows.flatMap((r) => [r.a, r.b]))];
  const pending = new Set(names),
    depth = new Map();
  while (pending.size) {
    let name =
      [...pending].find(
        (n) => !rows.some((r) => r.b === n && pending.has(r.a)),
      ) || pending.values().next().value;
    depth.set(
      name,
      Math.max(
        0,
        ...rows
          .filter((r) => r.b === name && depth.has(r.a))
          .map((r) => depth.get(r.a) + 1),
      ),
    );
    pending.delete(name);
  }
  const columns = Array.from(
    { length: Math.max(...depth.values()) + 1 },
    (_, i) => names.filter((n) => depth.get(n) === i),
  );
  const width = columns.length * 188 - 38,
    height = Math.max(...columns.map((c) => c.length)) * 52 + 28;
  const coords = new Map();
  columns.forEach((col, i) =>
    col.forEach((n, j) =>
      coords.set(n, [
        i * 188 + 75,
        height / 2 + (j - (col.length - 1) / 2) * 52,
      ]),
    ),
  );
  const paths = rows
    .map(({ a, b }) => {
      const [x, y] = coords.get(a),
        [u, v] = coords.get(b);
      const backward = x >= u;
      const d = backward
        ? `M${x} ${y - 17}V6H${u}V${v - 19}`
        : `M${x + 66} ${y}C${x + 100} ${y} ${u - 100} ${v} ${u - 68} ${v}`;
      return `<path d="${d}" stroke="#9389ff" stroke-width="1.7" fill="none" marker-end="url(#tip)"/>`;
    })
    .join("");
  const nodes = names
    .map((n) => {
      const [x, y] = coords.get(n);
      const source = rows.some((r) => r.a === n);
      return `<g transform="translate(${x} ${y})"><rect x="-66" y="-17" width="132" height="34" rx="8" fill="${source ? "#5845e5" : "#fff"}" stroke="${source ? "#7162ef" : "#d4d7ed"}"/><text text-anchor="middle" y="5" font-size="13" font-weight="600" fill="${source ? "white" : "#272946"}">${esc(n.length > 17 ? n.slice(0, 16) + "…" : n)}</text></g>`;
    })
    .join("");
  return `<div class="depMap"><svg role="img" aria-label="Source dependencies" viewBox="0 0 ${width} ${height}" style="min-width:${width * 0.78}px"><defs><marker id="tip" markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#9389ff"/></marker></defs>${paths}${nodes}</svg></div>`;
}
function routes(report) {
  return report.rows
    .map(
      ({ a, b, refs }) =>
        `<details class="relation"><summary>${esc(a)} <i>→</i> ${esc(b)} <small>${esc(refs[0].reason.split(" · ")[0])}</small></summary>${refs.map((r) => `<div>${fileLink(report, r)}<br><small>${esc(r.reason)}</small></div>`).join("")}</details>`,
    )
    .join("");
}
function summary(state) {
  return state.rootOnly
    ? "GitHub tree unavailable · root files only"
    : `${state.loaded.length} of ${state.selected.length} selected files read · ${state.eligible} eligible · ${state.count} files indexed${state.truncated ? " (partial tree)" : ""}`;
}
export function activity(el, state) {
  if (!el.isConnected) return;
  const total = state.selected.length,
    done = state.loaded.length + state.failed.length;
  if (!state.partial || state.partialCount !== state.loaded.length) {
    state.partial = state.report || trace(state.loaded, state.repo, state.ref);
    state.partialCount = state.loaded.length;
  }
  const report = state.report || state.partial;
  const active = [...state.active];
  const phase = state.rootOnly
    ? "Reading root files"
    : !total
      ? "Indexing repository"
      : done === total
        ? "Resolving connections"
        : "Reading code";
  el.innerHTML = `<section class="scan"><strong><i></i>${phase}</strong>
 <progress ${total ? 'value="' + done + '" max="' + total + '"' : ""}></progress>
 <div class="counters"><b>${state.loaded.length} files</b><b>${report.modules.length} imports & calls</b><b>${report.rows.length} dependencies</b></div>
 <div class="logfiles">${[...state.loaded.slice(-3).map((f) => "✓ " + f.name), ...active.slice(0, 3).map((f) => "… " + f)].map((t) => "<div>" + esc(t) + "</div>").join("") || "Requesting GitHub file tree…"}</div>
 ${report.rows
   .slice(-3)
   .map(
     (v) =>
       `<div class="signal">${esc(v.a)} → ${esc(v.b)} <small>${esc(v.refs[0].file)}</small></div>`,
   )
   .join("")}</section>${diagram(report.rows.slice(0, 10))}`;
}
function data(state) {
  return {
    repo: state.repo,
    ref: state.ref,
    rows: state.report.rows,
    modules: state.report.modules,
    files: state.loaded.map((f) => f.name),
    failed: state.failed,
    summary: summary(state),
  };
}
function inspection(info) {
  return `<div class="evidence"><h3>Source map</h3><p>${esc(info.summary)}</p>${diagram(info.rows)}
 <small>Static references, grouped by directory. Open a row to check its source. Imports and startup dependencies do not prove a live request.</small>
 <div class="connectionList">${routes(info) || "No supported service references found."}</div>
 <details><summary>${info.modules.length} internal imports & calls</summary><div class="moduleList">${info.modules.map((m) => `<div>${fileLink(info, m)} → ${esc(m.target)}</div>`).join("")}</div></details>
 <details><summary>Files read (${info.files.length}) · skipped reads (${info.failed.length})</summary><div class="moduleList">${[...info.files.map((f) => "✓ " + f), ...info.failed.map((f) => "× " + f)].map((f) => "<div>" + esc(f) + "</div>").join("")}</div></details></div>`;
}
const maps = new Map();
export function detachProof(g, edge) {
  const info = maps.get(g.reportId);
  if (!info?.proof[edge]) return;
  const proof = { ...info.proof };
  delete proof[edge];
  g.reportId = crypto.randomUUID();
  maps.set(g.reportId, { ...info, proof });
}
export function openReport(g, dialog) {
  const info = maps.get(g.reportId);
  if (info) dialog(info.repo, inspection(info));
}
export function hasReport(g) {
  return maps.has(g.reportId);
}
export function proofFor(g, a, b) {
  const info = maps.get(g.reportId);
  if (!info) return "";
  const p = info.proof[[a, b]];
  return p
    ? `<p>${esc(p.reason)} · ${fileLink(info, p)}</p>`
    : "<p>Inferred or manually added route.</p>";
}
export function scanReview(state, review, replace, aiGraph, manifestGraph) {
  const info = data(state);
  const built = architecture(state.report, state.repo.slice(0, 60));
  const choices = [];
  if (built) choices.push({ ...built, label: "Code references" });
  if (aiGraph)
    choices.push({ graph: aiGraph, proof: {}, label: "AI proposal" });
  if (manifestGraph)
    choices.push({
      graph: manifestGraph,
      proof: {},
      label: "Manifest estimate",
    });
  const root = document.createElement("section");
  $("#title").textContent = "Repository analysis";
  root.className = "report";
  root.innerHTML = `<h3>${esc(state.repo)}</h3><div class="scanResults">${state.loaded.length} files read · ${info.rows.length} dependencies · ${info.modules.length} module links</div>
 ${choices.length ? `<label>Simulation model<select id="simMode">${choices.map(({ label }, i) => `<option value="${i}">${label}</option>`).join("")}</select></label><div id="routePreview"></div><button id="applySource" class="primary">Open simulation →</button>` : "<p>Only source references were found. Try a documentation link for a simulation.</p>"}
 <button id="editSource">Change source</button>${inspection(info)}`;
  review.replaceChildren(root);
  if (!choices.length) return;
  const select = $("#simMode");
  function update() {
    const { graph, proof } = choices[select.selectedIndex];
    const sim = simulate(graph);
    const named = (id) => esc(graph.nodes.find((n) => n.id === id).name);
    $("#routePreview").innerHTML = `<div class="routeBox">${graph.edges
      .slice()
      .sort(
        ([a], [b]) =>
          graph.nodes.find((n) => n.id === a).x -
          graph.nodes.find((n) => n.id === b).x,
      )
      .map(
        ([a, b]) =>
          `<div>${named(a)} → ${named(b)} <small>${proof[[a, b]] ? fileLink(info, proof[[a, b]]) : "Inferred"}</small></div>`,
      )
      .join("")}</div>
 <p>${graph.nodes.length} nodes · ${graph.rps} req/s · ${sim.error.toFixed(1)}% simulated errors</p>
 <small>Read paths, roles and capacity are estimates. Optional integrations stay in the source map. The map is available in this tab until reload.</small>`;
    $("#applySource").onclick = () => {
      const id = crypto.randomUUID();
      maps.set(id, { ...info, proof: { ...proof } });
      if (maps.size > 12) maps.delete(maps.keys().next().value);
      replace({ ...graph, reportId: id });
    };
  }
  select.onchange = update;
  update();
}
