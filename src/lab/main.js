import "./style.css";
import { detachProof, proofFor, hasReport, openReport } from "./explorer";

import { importer } from "./import";
import { art, icon } from "./art";
import {
  kinds,
  node,
  sample,
  samples,
  simulate,
  diagnosis,
  canLink,
  valid,
  sink,
  cache,
} from "./model";
import { labTools } from "./tools";
const $ = (q) => document.querySelector(q),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  fmt = (n) => Math.round(n).toLocaleString("en-US");
const canvas = $("#canvas"),
  modal = $("#modal"),
  world = $("#world"),
  content = $("#content");
for (const e of document.querySelectorAll("[data-icon]")) {
  e.innerHTML = icon(e.dataset.icon);
  if (e.title) e.setAttribute("aria-label", e.title);
}
$("#share").setAttribute("aria-label", "Share");
let g = sample(),
  running = true,
  age = 0,
  z = 1,
  x = 0,
  y = 0,
  from = null,
  result,
  drag,
  notification,
  shared = false;
const past = [],
  future = [],
  history = [],
  events = [];
const key = "stacklab.v1",
  copy = () => structuredClone(g);
try {
  const fragment = location.hash.slice(1);
  const saved = JSON.parse(
    fragment ? decodeURIComponent(fragment) : localStorage.getItem(key),
  );
  if (valid(saved)) {
    g = saved;
    shared = !!fragment;
  }
} catch {}
function flash(s, ms = 3100) {
  clearTimeout(notification);
  $("#toast").textContent = s;
  $("#toast").hidden = false;
  notification = setTimeout(() => ($("#toast").hidden = true), ms);
}
const time = () =>
  [Math.floor(age / 60), age % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
function log(s) {
  events.unshift([time(), s]);
  events.length = Math.min(80, events.length);
  $("#count").textContent = events.length;
  $("#events").innerHTML = events
    .map(([t, msg]) => "<div><span>" + t + "</span>" + esc(msg) + "</div>")
    .join("");
}
function persist() {
  if (!shared)
    try {
      localStorage.setItem(key, JSON.stringify(g));
    } catch {
      flash("Local storage unavailable. Export a copy.");
    }
}
function dialog(title, html) {
  $("#title").textContent = title;
  content.innerHTML = html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
$("#close").onclick = () => modal.close();
modal.onclick = (e) => {
  if (
    (e.target === modal && e.clientX < modal.getBoundingClientRect().left) ||
    (e.target === modal && e.clientX > modal.getBoundingClientRect().right)
  )
    modal.close();
};
const btn = (id, label, c = "") =>
  `<button id="${id}" class="${c}">${label}</button>`;
function changed(old, msg) {
  if (old) {
    past.push(old);
    if (past.length > 60) past.shift();
    future.length = 0;
  }
  from = null;
  modal.close();
  log(msg);
  persist();
  draw();
  tick(false);
}
function mutate(msg, fn) {
  const old = copy();
  fn();
  if (!valid(g)) {
    g = old;
    flash("Invalid layout or limit reached.");
    return;
  }
  changed(old, msg);
}
function replace(p) {
  if (!valid(p)) return flash("Invalid project");
  const old = g;
  g = p;
  history.length = 0;
  changed(old, "Loaded " + g.title);
  fit();
}
function navigate(a, b) {
  if (!a.length) return;
  b.push(g);
  g = a.pop();
  changed(null, a === past ? "Undo" : "Redo");
  fit();
}
$("#undo").onclick = () => navigate(past, future);
$("#redo").onclick = () => navigate(future, past);
function presets() {
  dialog(
    "Open a scenario",
    samples.map((s, i) => btn("p" + i, s)).join("") +
      "<p>Changes are saved on this browser. Use Undo to return to the last layout.</p>",
  );
  samples.forEach((s, i) => ($("#p" + i).onclick = () => replace(sample(i))));
}
$("#project").onclick = presets;
$("#reset").onclick = () => {
  dialog(
    "Reset this scenario?",
    "<p>Restore the original topology, load and service states. Custom layouts reset to a blank canvas.</p>" +
      btn("confirm", "Reset", "primary"),
  );
  $("#confirm").onclick = () =>
    replace(sample(samples.includes(g.title) ? samples.indexOf(g.title) : 3));
};
function view() {
  world.style.transform = `translate(${x}px,${y}px) scale(${z})`;
  canvas.style.backgroundPosition = x + "px " + y + "px";
  $("#scale").textContent = Math.round(100 * z) + "%";
}
const vertical = () => canvas.clientWidth < 660 && canvas.clientHeight > 340;
const project = (n) => (vertical() ? { x: n.y * 1.18, y: n.x * 0.65 } : n);
const unproject = (a, b) => (vertical() ? [b / 0.65, a / 1.18] : [a, b]);
function fit() {
  canvas.classList.toggle("vertical", vertical());
  draw();
  const xs = g.nodes.map((n) => project(n).x),
    ys = g.nodes.map((n) => project(n).y),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!xs.length) {
    x = w / 2;
    y = h / 2;
    z = 1;
    view();
    return;
  }
  const a = Math.min(...xs),
    b = Math.max(...xs),
    c = Math.min(...ys),
    d = Math.max(...ys);
  z = Math.max(
    0.001,
    Math.min(
      1.32,
      (w - 20) / (b - a + (vertical() ? 250 : 198)),
      Math.max(120, h - 132) / (d - c + (vertical() ? 100 : 180)),
    ),
  );
  x = w / 2 - (z * (b + a)) / 2;
  y = h / 2 + 6 - z * ((d + c) / 2 + (vertical() ? 0 : 22));
  view();
}
function zoom(f, cx = canvas.clientWidth / 2, cy = canvas.clientHeight / 2) {
  const next = Math.max(0.001, Math.min(z * f, 3));
  x = cx - ((cx - x) * next) / z;
  y = cy - ((cy - y) * next) / z;
  z = next;
  view();
}
$("#more").onclick = () => zoom(1.24);
$("#less").onclick = () => zoom(1 / 1.24);
$("#fit").onclick = $("#scale").onclick = fit;
const pos = (e) => {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left - x) / z, (e.clientY - r.top - y) / z];
};
canvas.onwheel = (e) => {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
};
new ResizeObserver(fit).observe(canvas);
const find = (id) => g.nodes.find((n) => n.id === id);
function wires() {
  const line = (a, b) => {
    a = project(a);
    b = project(b);
    if (vertical()) {
      const Y = a.y + 39,
        W = b.y - 39,
        r = Math.max(36, Math.abs(Y - W) / 2);
      return `M${a.x} ${Y} C${a.x} ${Y + r} ${b.x} ${W - r} ${b.x} ${W}`;
    }
    const X = a.x + 54,
      Y = b.x - 54,
      r = Math.max(36, Math.abs(X - Y) / 2);
    return `M${X} ${a.y} C${X + r} ${a.y} ${Y - r} ${b.y} ${Y} ${b.y}`;
  };
  $("#wires").innerHTML = g.edges
    .map(([a, b], i) => {
      const f = result.flows[[a, b]] || 0,
        D = line(find(a), find(b)),
        color = result.stats[b].loss > 0.001 ? "#eb535a" : "#6558f7";
      return `<path id="path${i}" d="${D}" stroke="${f ? color : "#acb6cb"}" opacity=".62" stroke-width="2.6" fill="none" ${f ? "" : 'stroke-dasharray="6 6"'}/>
 <path d="${D}" stroke="transparent" stroke-width="17" fill="none" data-edge="${i}" style="cursor:pointer"><title>${fmt(f)} req/s · Edit connection</title></path>
 ${f && running && !matchMedia("(prefers-reduced-motion: reduce)").matches ? Array.from({ length: Math.min(5, Math.ceil(f / 630)) }, (_, j) => `<circle r="4.3" fill="${color}" stroke="white" pointer-events="none"><animateMotion dur="1.85s" begin="-${j * 0.56 + i * 0.23}s" repeatCount="indefinite"><mpath href="#path${i}"/></animateMotion></circle>`).join("") : ""}`;
    })
    .join("");
}
function draw() {
  $("#mapBtn").hidden = !hasReport(g);
  result = simulate(g);
  $("#undo").disabled = !past.length;
  $("#redo").disabled = !future.length;
  $("#name").textContent = g.title;
  $("#load").value = g.rps;
  $("#rate").textContent = fmt(g.rps) + " req/s";
  $("#empty").hidden = g.nodes.length > 0;
  $("#toggle").innerHTML = running
    ? icon("pause") + "Pause"
    : icon("play") + "Run";
  $("#state").textContent = running ? "Simulating" : "Paused";
  $("#state").style.color = running ? "" : "#677189";
  canvas.classList.toggle("connecting", !!from);
  $("#nodes").innerHTML = g.nodes
    .map((n) => {
      const s = result.stats[n.id],
        status = !n.up ? "off" : s.loss > 0.001 ? "bad" : s.in ? "" : "idle";
      return `<button class="unit ${status} ${from === n.id ? "selected" : ""}" data-id="${n.id}" style="left:${project(n).x}px;top:${project(n).y}px" title="${esc(n.name)} · Configure service">${art(n.k, n.id)}<i class="led"></i><b>${esc(n.name)}</b><small>${n.up ? fmt(s.in) + " req/s" : cache(n.k) ? "Bypassed" : "Offline"}</small>${n.k === "users" ? "" : '<i class="port"></i>'}${sink(n.k) ? "" : '<i class="port out" title="Connect output"></i>'}</button>`;
    })
    .join("");
  wires();
}
const chartNames = [
  ["Throughput", "req/s", "#644eff"],
  ["Avg. latency", "ms", "#2086eb"],
  ["Error rate", "%", "#e54c60"],
  ["Healthy nodes", "", "#109775"],
];
function tick(add) {
  if (add) age++;
  const nums = [
    result.ok,
    result.latency,
    result.error,
    g.nodes.filter(
      (n) =>
        n.up && result.stats[n.id].loss < 0.001 && result.stats[n.id].in > 0,
    ).length,
  ];
  if (add || !history.length) history.push(nums);
  else history[history.length - 1] = nums;
  if (history.length > 60) history.shift();
  $("#clock").textContent = time();
  $("#graphs").innerHTML = chartNames
    .map(([label, unit, color], i) => {
      const vals = history.map((r) => r[i]),
        max = Math.max(1, ...vals) * 1.13;
      const points = vals.map((v, j) => [
        (240 * j) / Math.max(1, vals.length - 1),
        43 - (39 * v) / max,
      ]);
      if (points.length === 1) points.push([240, points[0][1]]);
      const path = "M" + points.join(" L");
      return `<div class="metric">${label}<div><b>${i === 0 ? fmt(nums[i]) : i === 3 ? nums[i] + " / " + g.nodes.length : nums[i].toFixed(1)}</b> ${unit}</div><svg viewBox="0 0 240 46" preserveAspectRatio="none"><defs><linearGradient id="grad${i}" x2="0" y2="100%"><stop stop-color="${color}" stop-opacity=".2"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs><path d="M0 43H240M0 22H240M0 1H240" stroke="#e5e9f1" stroke-dasharray="3 4"/><path d="${path} L240 46H${points[0][0]}Z" fill="url(#grad${i})"/><path d="${path}" fill="none" stroke="${color}" stroke-width="2"/><circle cx="240" cy="${points.at(-1)[1]}" r="3" fill="${color}"/></svg></div>`;
    })
    .join("");
}
$("#toggle").onclick = () => {
  running = !running;
  log(running ? "Resumed" : "Paused timeline · edits still preview instantly");
  draw();
};
let loadStart;
$("#load").oninput = (e) => {
  loadStart ??= copy();
  g.rps = Number(e.target.value);
  draw();
  tick(false);
};
$("#load").onchange = () => {
  changed(loadStart, "Traffic set to " + g.rps + " req/s");
  loadStart = null;
};
for (const id of ["log", "metrics"])
  $("#" + id).onclick = () => {
    for (const t of ["log", "metrics"])
      $("#" + t).classList.toggle("active", t === id);
    $("#graphs").hidden = id === "log";
    $("#events").hidden = id !== "log";
  };
function power(n) {
  mutate(n.name + (n.up ? " offline" : " restored"), () => (n.up = !n.up));
  flash(diagnosis(g, result), 4400);
}
$("#fault").onclick = () => {
  dialog(
    "Inject or recover a fault",
    "<p>Toggle a simulated service. Offline caches pass traffic to their origin.</p>" +
      g.nodes
        .map((n) =>
          btn(
            "n" + n.id,
            (n.up ? "Stop " : "Restore ") + esc(n.name),
            n.up ? "danger" : "primary",
          ),
        )
        .join("") +
      (!g.nodes.length ? "Add components first." : ""),
  );
  g.nodes.forEach((n) => ($("#n" + n.id).onclick = () => power(n)));
};
function configure(n) {
  const s = result.stats[n.id];
  dialog(
    n.name,
    `<p>${kinds[n.k][4]}</p><pre>${fmt(s.in)} req/s in · ${fmt(s.loss)} failed/s\n${n.up ? fmt(s.util * 100) + "% load" : "Offline"}${cache(n.k) ? " · " + fmt(s.hit) + " cache hits/s" : ""}</pre>
 <form id="config"><label>Name<input id="label" maxlength="26" required value="${esc(n.name)}"></label><label>Capacity (req/s)<input id="capacity" type="number" min="1" max="100000" required value="${n.cap}"></label>
 ${cache(n.k) ? `<label>Cache hit rate (%)<input id="hit" type="number" min="0" max="100" required value="${n.hit}"></label>` : ""}
 <button class="primary">Apply changes</button></form>
 ${sink(n.k) ? "" : btn("connect", "Connect output →")}${btn("power", n.up ? "Take offline" : "Restore service")}${btn("remove", "Delete node", "danger")}`,
  );
  $("#config").onsubmit = (e) => {
    e.preventDefault();
    mutate("Updated " + n.name, () => {
      n.name = $("#label").value.trim() || n.name;
      n.cap = Number($("#capacity").value);
      if ($("#hit")) n.hit = Number($("#hit").value);
    });
  };
  $("#power").onclick = () => power(n);
  $("#remove").onclick = () =>
    mutate("Removed " + n.name, () => {
      for (const edge of g.edges) if (edge.includes(n.id)) detachProof(g, edge);
      g.nodes = g.nodes.filter((m) => m !== n);
      g.edges = g.edges.filter((e) => !e.includes(n.id));
    });
  if ($("#connect")) $("#connect").onclick = () => connecting(n.id);
}
function connecting(id) {
  modal.close();
  from = id;
  draw();
  flash("Choose a destination. Tap empty space to cancel.", 12000);
}
function link(a, b) {
  if (!canLink(g, a, b)) {
    from = null;
    draw();
    flash("Invalid route. Check direction, duplicates or loops.");
    return;
  }
  $("#toast").hidden = true;
  mutate(find(a).name + " → " + find(b).name, () => g.edges.push([a, b]));
}
function clickNode(n) {
  if (from) link(from, n.id);
  else configure(n);
}
function insert(k, point) {
  let [cx, cy] = unproject(
    ...(point || [
      (canvas.clientWidth / 2 - x) / z,
      (canvas.clientHeight / 2 - y) / z,
    ]),
  );
  if (!point)
    while (
      g.nodes.some((n) => Math.abs(n.x - cx) < 175 && Math.abs(n.y - cy) < 170)
    )
      cx += 230;
  const id = Math.max(0, ...g.nodes.map((n) => n.id)) + 1;
  const count = g.nodes.filter((n) => n.k === k).length;
  mutate("Added " + kinds[k][0], () =>
    g.nodes.push(
      node(
        k,
        id,
        Math.round(cx),
        Math.round(cy),
        kinds[k][0] + (count ? " " + (count + 1) : ""),
      ),
    ),
  );
  if (!point) fit();
}
function library() {
  return Object.entries(kinds)
    .map(
      ([k, [name, , , c]]) =>
        (k === "api"
          ? "<small>Compute</small>"
          : k === "cache"
            ? "<small>Data & cache</small>"
            : k === "users"
              ? "<small>Network</small>"
              : "") +
        `<button data-kind="${k}"><i style="color:${c}">${icon(k)}</i>${name}</button>`,
    )
    .join("");
}
$("#items").innerHTML = library();
$("#plus").onclick = () => {
  dialog("Add component", library());
  content
    .querySelectorAll("[data-kind]")
    .forEach((b) => (b.onclick = () => insert(b.dataset.kind)));
};
canvas.addEventListener("touchend", (e) => e.preventDefault(), {
  passive: false,
});
$("#items").addEventListener("touchend", (e) => e.preventDefault(), {
  passive: false,
});
document.onpointerdown = (e) => {
  if (e.button !== 0 || modal.open) return;
  const item = e.target.closest("#items button"),
    unit = e.target.closest(".unit");
  if (!item && !canvas.contains(e.target)) return;
  drag = {
    sx: e.clientX,
    sy: e.clientY,
    x,
    y,
    item: item?.dataset.kind,
    n: unit && find(+unit.dataset.id),
    old: copy(),
    port: e.target.matches(".out"),
    edge: e.target.dataset.edge,
    pid: e.pointerId,
  };
  if (drag.n) {
    drag.nx = drag.n.x;
    drag.ny = drag.n.y;
  }
};
document.onpointermove = (e) => {
  const d = drag;
  if (!d || d.pid !== e.pointerId) return;
  const dx = e.clientX - d.sx,
    dy = e.clientY - d.sy;
  if (!d.moved && Math.hypot(dx, dy) < 5) return;
  d.moved = true;
  if (d.item) {
    if (!d.ghost) {
      d.ghost = document.createElement("button");
      d.ghost.style.cssText = "position:fixed;pointer-events:none;z-index:5";
      d.ghost.textContent = kinds[d.item][0];
      document.body.append(d.ghost);
    }
    d.ghost.style.left = e.clientX + "px";
    d.ghost.style.top = e.clientY + "px";
  } else if (d.port) {
    const [px, py] = pos(e);
    wires();
    $("#wires").insertAdjacentHTML(
      "beforeend",
      `<path d="M${project(d.n).x + (vertical() ? 0 : 54)} ${project(d.n).y + (vertical() ? 39 : 0)}L${px} ${py}" stroke="#5947ed" stroke-dasharray="6 4" stroke-width="3"/>`,
    );
  } else if (d.n && !from) {
    const [u, v] = unproject(dx / z, dy / z);
    d.n.x = Math.round(d.nx + u);
    d.n.y = Math.round(d.ny + v);
    const b = $('[data-id="' + d.n.id + '"]');
    b.style.left = project(d.n).x + "px";
    b.style.top = project(d.n).y + "px";
    wires();
  } else {
    x = d.x + dx;
    y = d.y + dy;
    view();
  }
};
document.onpointercancel = () => {
  if (drag) {
    drag.ghost?.remove();
    g = drag.old;
    drag = null;
    draw();
  }
};
document.onpointerup = (e) => {
  const d = drag;
  if (!d || d.pid !== e.pointerId) return;
  drag = null;
  d.ghost?.remove();
  const target = document.elementFromPoint(e.clientX, e.clientY);
  if (d.item) {
    if (!d.moved) insert(d.item);
    else if (canvas.contains(target)) insert(d.item, pos(e));
    return;
  }
  if (d.port && !from) {
    const b = target?.closest(".unit");
    if (d.moved && b) link(d.n.id, +b.dataset.id);
    else connecting(d.n.id);
    return;
  }
  if (d.moved) {
    if (d.n && !from) changed(d.old, "Moved " + d.n.name);
    return;
  }
  if (d.n) clickNode(d.n);
  else if (from) {
    from = null;
    draw();
    $("#toast").hidden = true;
  } else if (d.edge !== undefined) {
    const [a, b] = g.edges[d.edge];
    dialog(
      "Connection",
      esc(find(a).name) +
        " → " +
        esc(find(b).name) +
        " · " +
        fmt(result.flows[[a, b]] || 0) +
        " req/s" +
        proofFor(g, a, b) +
        btn("cut", "Remove connection", "danger"),
    );
    $("#cut").onclick = () =>
      mutate("Disconnected route", () => {
        detachProof(g, g.edges[d.edge]);
        g.edges.splice(d.edge, 1);
      });
  }
};
document.addEventListener("click", (e) => {
  if (e.detail !== 0) return;
  const u = e.target.closest(".unit"),
    b = e.target.closest("#items button");
  if (u) clickNode(find(+u.dataset.id));
  if (b) insert(b.dataset.kind);
});
document.onkeydown = (e) => {
  if (modal.open) return;
  if (e.key === "Escape") {
    from = null;
    draw();
    $("#toast").hidden = true;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    $(e.shiftKey ? "#redo" : "#undo").click();
  }
};
$("#help").onclick = () =>
  dialog(
    "Your first incident",
    `<p>1. Open Inject fault and stop Redis. Watch the database overload.</p><p>2. Click PostgreSQL and raise capacity to 2,000 req/s. Check the recovery in Metrics, then restore Redis.</p><p>3. Drag components onto the grid. Drag a right port onto a destination, or click a node and choose Connect output. Click a line to remove it.</p><p>Pan the grid, scroll to zoom, or use Fit. Click the project name to switch scenarios. Open Lab tools for analysis.</p><details><summary>Model assumptions</summary>Steady-state reads, evenly split branches, no queues or retries. Only balancers skip offline targets. Caches fail open. Latency is a weighted mean for successes with a synthetic load penalty. Charts show the last 60 simulated seconds. Values are estimates, never traffic sent to real servers.</details>`,
  );
$("#share").onclick = () => {
  const link =
    location.href.split("#")[0] + "#" + encodeURIComponent(JSON.stringify(g));
  dialog(
    "Share snapshot",
    "<p>The link contains this topology and its settings. Keep secrets out of node names. Shared views are temporary until you save them.</p><textarea id='link' readonly></textarea>" +
      btn("copy", "Copy link", "primary") +
      btn("export", "Export JSON") +
      '<label>Import JSON<input id="import" type="file" accept=".json"></label>' +
      (shared ? btn("own", "Replace my local project with this copy") : ""),
  );
  $("#link").value = link;
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(link);
      $("#copy").textContent = "Copied!";
    } catch {
      $("#link").select();
    }
  };
  $("#export").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(g, null, 2)]));
    a.download = "stacklab.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $("#import").onchange = async (e) => {
    try {
      const f = e.target.files[0];
      if (f.size > 64000) throw Error();
      const v = JSON.parse(await f.text());
      if (!valid(v)) throw Error();
      replace(v);
    } catch {
      $("#link").value = "Invalid StackLab JSON.";
    }
  };
  if ($("#own"))
    $("#own").onclick = () => {
      shared = false;
      window.history.replaceState(null, "", location.pathname);
      persist();
      modal.close();
    };
};
$("#tools").onclick = () =>
  labTools({ dialog, btn, esc, g: copy(), result, replace, log });
draw();
fit();
tick(false);
log(shared ? "Shared snapshot opened" : "Simulation started · " + g.title);
setInterval(() => {
  if (running) tick(true);
}, 1000);

const importActions = { dialog, btn, replace, esc };
$("#source").onclick = () => importer(importActions);
if (new URLSearchParams(location.search).has("import")) importer(importActions);
else if (
  !location.hash &&
  !localStorage.getItem(key) &&
  !localStorage.getItem("stacklab.welcome")
) {
  localStorage.setItem("stacklab.welcome", "1");
  importer(importActions, true);
}

$("#mapBtn").onclick = () => openReport(g, dialog);
