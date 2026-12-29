import "./judges.css";
import { art, icon } from "./art";
import { sample, simulate } from "./model";

const $ = (q) => document.querySelector(q);
const pos = [
  [67, 283],
  [202, 208],
  [347, 126],
  [347, 301],
  [489, 213],
  [628, 290],
];
const fmt = (n) => Math.round(n).toLocaleString("en-US");
const lab = sample();
const redis = lab.nodes.find((n) => n.k === "cache"),
  db = lab.nodes.find((n) => n.k === "db");
const base = db.cap;
let stage = 0;

$("#services").innerHTML = lab.nodes
  .map(({ k, name, id }, i) => {
    const [x, y] = pos[i];
    return `<g transform="translate(${x} ${y})" class="part" id="part${id}">
 <path d="M-59 8L0 -22L59 8L0 40Z" fill="#6a6cb0" opacity=".18"/>
 <path d="M-61 -3L0 -35L61 -3V5L0 37L-61 5Z" fill="#d0d6ed" stroke="#b6bfde"/>
 <path d="M-61 -3L0 -35L61 -3L0 29Z" fill="white" stroke="#cad1ed"/>
 <g class="hardware">${art(k, "demo" + id).replace("<svg ", '<svg x="-49" y="-90" width="98" height="96" ')}</g>
 <circle class="led" cx="0" cy="33" r="4.5" stroke="white" stroke-width="2"/>
 <text y="61" text-anchor="middle">${name}</text>
 <text class="value" y="81" text-anchor="middle"></text></g>`;
  })
  .join("");
$("#flow").innerHTML = ["api", "cache", "db"]
  .map((k, i) => art(k, "flow" + i))
  .join("<span>→</span>");
$("#reset").innerHTML = icon("reset");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
function paint() {
  redis.up = stage === 0;
  db.cap = stage === 2 ? 2000 : base;
  const r = simulate(lab),
    load = r.stats[db.id].in;
  $("#demo").dataset.step = stage;
  lab.nodes.forEach((n) => {
    const stats = r.stats[n.id],
      el = $("#part" + n.id);
    el.classList.toggle("off", !n.up);
    el.classList.toggle("bad", stats.loss > 0);
    el.querySelector(".value").textContent = n.up
      ? fmt(stats.in) + " req/s"
      : "Offline";
  });
  $("#links").innerHTML = lab.edges
    .map(([a, b], i) => {
      const d = "M" + pos[a - 1].join(" ") + "L" + pos[b - 1].join(" ");
      const color = r.stats[b].loss > 0 ? "#dc4857" : "#6754e6";
      const count = Math.ceil(r.flows[[a, b]] / 600);
      return (
        `<path d="${d}" stroke="#e4e6fb" stroke-width="10"/><path d="${d}" stroke="${color}" stroke-width="2.6"/>` +
        (motion.matches
          ? ""
          : Array.from(
              { length: count },
              (_, j) =>
                `<circle r="5" stroke="white" stroke-width="1.5" fill="${color}"><animateMotion path="${d}" dur="1.8s" begin="-${(1.8 * j) / count + i * 0.36}s" repeatCount="indefinite"/></circle>`,
            ).join(""))
      );
    })
    .join("");
  $("#load").textContent = fmt(load);
  $("#capacity").textContent = "of " + fmt(db.cap) + " req/s";
  $("#ok").textContent = fmt(r.ok);
  $("#errors").textContent = r.error.toFixed(1) + "%";
  $("#loss").textContent = fmt(r.failed) + " failed/s";
  $("#health").textContent = ["Healthy", "Overloaded", "Recovered"][stage];
  $("#step").textContent = "0" + (stage + 1) + " / 03";
  $("#action").innerHTML =
    icon(["bolt", "db", "reset"][stage]) +
    ["Stop Redis", "Scale PostgreSQL", "Run again"][stage];
  $("#reset").hidden = stage !== 1;
  $("#explanation").textContent = [
    "Redis handles 70% of reads. Stop it to see if PostgreSQL can handle the full load.",
    "PostgreSQL can serve only 700 of 1,800 reads per second. Increase its capacity to 2,000 to recover.",
    "All requests succeed with Redis still offline. Open the playground to test a different fix.",
  ][stage];
  document
    .querySelectorAll(".launch")
    .forEach(
      (a) =>
        (a.href = "./stacklab.html#" + encodeURIComponent(JSON.stringify(lab))),
    );
}
$("#action").onclick = () => {
  stage = (stage + 1) % 3;
  paint();
};
$("#reset").onclick = () => {
  stage = 0;
  paint();
  $("#action").focus();
};
motion.addEventListener("change", paint);
paint();
