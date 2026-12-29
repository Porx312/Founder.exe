import "./style.css";
import { logo, bot, person } from "./art";
import { team, initial, move, payroll } from "./game";
import { cloud, save, restore, brief, voice, ready } from "./services";
const $ = (q) => document.querySelector(q);
$("h1").innerHTML = logo();
$("#bot").innerHTML = bot;
const block = (x, y, p = false) =>
  $(".skyline").insertAdjacentHTML(
    "beforeend",
    '<i style="left:' +
      x * 2.5 +
      "%;bottom:calc(18px + " +
      y * 2.5 +
      "vw);" +
      (p ? "background:var(--pink)" : "") +
      '"></i>',
  );
[
  2, 1, 3, 2, 1, 0, 2, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 1, 0, 1, 0, 1, 2, 1, 3, 1, 0, 2, 3,
].forEach((n, x) => {
  for (let y = -1; y < n; y++) block(x, y);
});
[
  [3, 4],
  [8, 1, 1],
  [9, 0, 1],
  [6, 3, 1],
  [33, 4],
  [31, 2, 1],
  [37, 2],
  [36, 6, 1],
  [1, 8],
  [38, 9],
  [7, 6],
  [29, 1, 1],
].forEach((v) => block(...v));
$(".people").innerHTML = team
  .map(
    ([name, job, , , description], i) =>
      "<article>" +
      person(i) +
      "<b>" +
      name +
      " / " +
      job +
      "</b><p>" +
      description +
      "</p></article>",
  )
  .join("");
$("#mode").textContent = cloud
  ? "Connected edition · Set an access code inside the office to use configured services."
  : "Local edition · Play all seven days in your browser. The team follows fixed rules. The optional cloud integrations below require configuration.";
$("#partners").innerHTML = [
  [
    "JavaScript",
    "Runs the economy, draws the pixel characters and saves your progress in this browser.",
    "Playable",
  ],
  [
    "Convex",
    "Saves and restores your studio and runs server-side actions for team requests.",
    "Cloud",
  ],
  [
    "Mastra",
    "Gives each hire a role and turns a founder’s brief into a short recommendation.",
    "Cloud",
  ],
  [
    "Supermemory",
    "Retrieves notes from previous conversations with each hire.",
    "Cloud",
  ],
  [
    "Firecrawl",
    "Reads a public reference page to inform the team’s advice.",
    "Cloud",
  ],
  [
    "AssemblyAI",
    "Transcribes a voice message into an editable brief.",
    "Cloud",
  ],
  [
    "Sentry",
    "Collects browser exceptions when a project DSN is supplied.",
    "Optional",
  ],
]
  .map(
    ([n, d, t]) =>
      "<div><b>" +
      n +
      "</b><span>" +
      d +
      "</span><small>" +
      t.toUpperCase() +
      "</small></div>",
  )
  .join("");
let s = initial(),
  selected = -1;
try {
  s = JSON.parse(localStorage.founder1) || s;
} catch {}
const office = $("#office"),
  panel = $("#panel");
function open() {
  office.showModal();
  render();
}
for (let q of [".play", ".launch", "#preview"]) $(q).onclick = open;
$("#exit").onclick = () => office.close();
$("#reset").onclick = () => {
  panel.innerHTML =
    '<h3>Start over?</h3>Your current run will be erased.<button data-do="reset">Start from day 1</button><button data-do="back">Cancel</button>';
};
$("#next").onclick = () => act("next");
function act(a, i) {
  if (a === "reset") s = initial();
  else s = move(s, a, i);
  selected = -1;
  try {
    localStorage.founder1 = JSON.stringify(s);
  } catch {}
  render();
  if (ready())
    save(s).catch(() => ($("#status").textContent = "Local save only"));
}
const fmt = (n) => "$" + n.toLocaleString("en-US");
function render() {
  $("#day").textContent = s.day;
  $("#money").textContent = fmt(s.cash);
  $("#users").textContent = s.users + " / 20 clients";
  $("#next").disabled = !!s.end;
  $("#next").textContent = s.day === 7 ? "Finish →" : "End day →";
  $("#status").textContent = cloud ? "Cloud edition" : "Local demo";
  $("#history").textContent = s.log.slice(0, 3).join("\n");
  const before = Array.from(document.querySelectorAll(".actor"), (el) => [
    el.dataset.i,
    el.style.left,
    el.style.top,
  ]);
  $("#sprites").innerHTML = s.staff
    .map((v, i) => {
      if (!v) return "";
      const [x, y] =
        v === s.day
          ? [
              [30, 69],
              [46, 53],
              [68, 72],
            ][i]
          : [
              [40, 72],
              [51, 62],
              [59, 73],
            ][i];
      return (
        '<button class="actor" style="left:' +
        x +
        "%;top:" +
        y +
        '%" data-do="select" data-i="' +
        i +
        '"><span>' +
        team[i][0] +
        (v === s.day ? " ✓" : "") +
        "</span>" +
        person(i) +
        "</button>"
      );
    })
    .join("");
  for (const el of document.querySelectorAll(".actor")) {
    const [, left, top] = before.find((p) => p[0] === el.dataset.i) || [
      "",
      "83%",
      "59%",
    ];
    if (
      left !== el.style.left &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      el.animate(
        [
          { left, top },
          { left: el.style.left, top: el.style.top },
        ],
        { duration: 760, easing: "steps(14)" },
      );
  }
  let summary =
    "<small>STUDIO / DAY " +
    s.day +
    "</small><h3>" +
    (s.end || (s.sent ? "Reach 20 clients" : "Launch a product")) +
    "</h3><p>" +
    (s.sent ? "Product live" : s.build + " / 2 features") +
    " · " +
    s.design +
    ' design passes</p><progress max="' +
    (s.sent ? 20 : 2) +
    '" value="' +
    (s.sent ? s.users : s.build) +
    '"></progress><p>Daily costs ' +
    fmt(250 + payroll(s)) +
    " · Sales " +
    fmt(100 * s.users) +
    "</p>";
  if (s.end) {
    panel.innerHTML =
      summary +
      "<p>" +
      s.users +
      " customers · " +
      fmt(s.cash) +
      ' left</p><button data-do="reset">Play again</button>';
    return;
  }
  if (selected < 0) {
    panel.innerHTML =
      summary +
      "<p>Get 20 clients by day 7. Each hire can work once a day. Rent is $250/day.</p>" +
      (!s.sent && s.build >= 2
        ? '<button data-do="launch">Launch product ↗</button>'
        : "") +
      team
        .map(
          ([n, j, c], i) =>
            '<button class="row" data-do="' +
            (s.staff[i] ? "select" : "hire") +
            '" data-i="' +
            i +
            '">' +
            person(i) +
            n +
            "<br>" +
            j +
            "<span>" +
            (s.staff[i]
              ? s.staff[i] === s.day
                ? "Done ✓"
                : "Task →"
              : "Hire $" + c + "/d") +
            "</span></button>",
        )
        .join("") +
      (cloud ? '<button data-do="connect">Cloud access</button>' : "");
  } else {
    let [n, j, c, t, d] = team[selected];
    panel.innerHTML =
      "<small>" +
      j +
      " / $" +
      c +
      " per day</small><h3>" +
      n +
      "</h3><p>" +
      d +
      '</p><button data-do="work" ' +
      (s.staff[selected] === s.day || (selected === 2 && !s.sent)
        ? "disabled"
        : "") +
      ">" +
      (s.staff[selected] === s.day
        ? "Done for today"
        : selected === 2 && !s.sent
          ? "Launch first"
          : t) +
      '</button><button class="row" data-do="back">← Team</button>' +
      (cloud
        ? '<input id="brief" maxlength="400" placeholder="Ask for advice"><input id="url" type="url" placeholder="Reference URL (optional)"><button data-do="voice">Record 6 seconds</button><button data-do="ask">Ask ' +
          n +
          '</button><p id="reply" aria-live="polite"></p>'
        : "");
  }
}
office.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-do]");
  if (!b) return;
  const a = b.dataset.do,
    i = Number(b.dataset.i);
  if (a === "back" || a === "select") {
    selected = a === "back" || s.end ? -1 : i;
    render();
    return;
  }
  if (a === "connect") {
    panel.innerHTML =
      '<h3>Cloud access</h3><input type="password" id="code" placeholder="Private preview code"><button data-do="unlock">Connect & save current run</button><button data-do="restore">Restore last cloud save</button><button data-do="back">Cancel</button>';
    return;
  }
  if (a === "restore") {
    sessionStorage.code = $("#code").value;
    try {
      const data = await restore();
      if (!data) {
        b.textContent = "No save on this device";
        return;
      }
      s = JSON.parse(data);
      localStorage.founder1 = data;
      selected = -1;
      render();
    } catch {
      b.textContent = "Could not restore";
    }
    return;
  }
  if (a === "unlock") {
    sessionStorage.code = $("#code").value;
    try {
      await save(s);
      render();
      $("#status").textContent = "Snapshot saved";
    } catch {
      b.textContent = "Check your code and retry";
    }
    return;
  }
  if (a === "voice" || a === "ask") {
    let reply = $("#reply"),
      input = $("#brief");
    if (!ready()) {
      reply.textContent = "Enter your code under Team → Cloud access.";
      return;
    }
    b.disabled = true;
    reply.textContent = a === "voice" ? "Listening…" : "Thinking…";
    try {
      if (a === "voice") {
        input.value = await voice();
        reply.textContent = "Edit your brief before sending.";
      } else
        reply.textContent = await brief(
          selected,
          input.value,
          $("#url").value,
          s,
        );
    } catch {
      reply.textContent =
        "Request failed. Check your code, permissions and cloud settings.";
    } finally {
      b.disabled = false;
    }
    return;
  }
  act(a, a === "work" ? selected : i);
});
