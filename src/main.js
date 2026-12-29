import "./style.css";
import { bot, person } from "./art";
import { team, initial, move, payroll } from "./game";
import { template, productPage } from "./product";
import {
  audit,
  capabilities,
  cloud,
  save,
  restore,
  brief,
  voice,
  ready,
} from "./services";
const $ = (q) => document.querySelector(q);
$("#bot").innerHTML = bot;
$(".cast").innerHTML = team
  .map((_, i) => "<span>" + person(i) + "</span>")
  .join("");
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
    "Simulates payroll and revenue, animates the team and exports a launch page you can keep.",
    "Playable",
  ],
  [
    "Convex",
    "Saves and restores your studio and runs server-side actions for team requests.",
    "Cloud",
  ],
  [
    "Mastra",
    "Uses Gemini 3.1 Flash-Lite for team advice and launch headlines. The demo allows 10 requests per studio and 20 total per UTC day.",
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
    "Daytona",
    "Checks the exported page in a disposable Python sandbox for mobile layout metadata, page structure and a contact link.",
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
let enabled = {};
const badges = Array.from(document.querySelectorAll("#partners small"));
function updateStack() {
  badges[1].textContent =
    enabled.preview === undefined
      ? cloud
        ? "Unverified"
        : "Local only"
      : "Connected";
  badges.at(-1).textContent = import.meta.env.VITE_SENTRY_DSN
    ? "DSN set"
    : "Optional";
  for (const [i, key] of [
    "mastra",
    "supermemory",
    "firecrawl",
    "assemblyai",
    "daytona",
  ].entries())
    badges[i + 2].textContent =
      enabled[key] && enabled.preview ? "Key set" : "Optional";
  if (cloud)
    $("#mode").textContent = enabled.preview
      ? "Play without signing in. Enter a private preview code for connected features. “Key set” indicates configuration only."
      : enabled.preview === false
        ? "Convex is reachable. Private actions require a preview code on the server."
        : "Play locally. The cloud connection is not verified yet.";
}
updateStack();
capabilities()
  .then((flags) => {
    enabled = flags;
    updateStack();
  })
  .catch(() => {});
let s = initial(),
  selected = -1;
try {
  const prev = JSON.parse(localStorage.founder1);
  if (validRun(prev)) s = prev;
} catch {}
function validRun(r) {
  return (
    !!r &&
    Array.isArray(r.staff) &&
    r.staff.length === 3 &&
    Array.isArray(r.log) &&
    [r.day, r.build, r.design, r.cash, r.users, ...r.staff].every(
      Number.isFinite,
    ) &&
    typeof r.end === "string" &&
    ["", "You made it!", "Bankrupt", "Target missed"].includes(r.end)
  );
}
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
  $("#status").textContent = ready() ? "Cloud enabled" : "Saved locally";
  $("#history").hidden = false;
  $("#next").disabled = !!s.end;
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
  const labButton =
    '<button class="lab" data-do="lab">✳ Product studio ↗</button>';
  if (s.end) {
    panel.innerHTML =
      summary +
      "<p>" +
      s.users +
      " customers · " +
      fmt(s.cash) +
      ' left</p><button data-do="reset">Play again</button>' +
      labButton;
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
      labButton +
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
      (cloud && enabled.mastra && enabled.preview
        ? '<input id="brief" maxlength="400" placeholder="Ask for advice">' +
          (enabled.firecrawl
            ? '<input id="url" type="url" placeholder="Reference URL (optional)">'
            : "") +
          (enabled.assemblyai
            ? '<button data-do="voice">Record 6 seconds</button>'
            : "") +
          '<button data-do="ask">Ask ' +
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
  if (a === "lab") {
    showLab();
    return;
  }
  if (a === "disconnect") {
    delete sessionStorage.code;
    render();
    return;
  }
  if (a === "connect") {
    panel.innerHTML =
      '<h3>Cloud access</h3><button data-do="back" class="row">← Team</button><p>Private tests only. Saving syncs your current run and launch page to Convex. Restoring replaces this browser’s run.</p><input type="password" id="code" placeholder="Private preview code"><button data-do="unlock">Connect & save current run</button><button data-do="restore">Restore last cloud save</button><button data-do="disconnect">Disconnect</button>';
    return;
  }
  if (a === "restore") {
    sessionStorage.code = $("#code").value;
    try {
      const data = await restore();
      if (!data) {
        delete sessionStorage.code;
        b.textContent = "No save on this device";
        return;
      }
      const recovered = JSON.parse(data);
      if (!validRun(recovered)) throw Error("Invalid snapshot");
      s = recovered;
      localStorage.founder1 = data;
      selected = -1;
      render();
    } catch {
      delete sessionStorage.code;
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
      delete sessionStorage.code;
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
          $("#url")?.value || "",
          s,
        );
    } catch (error) {
      reply.textContent =
        (typeof error.data === "string" ? error.data : null) ||
        "Request failed. Check your code, permissions and cloud settings.";
    } finally {
      b.disabled = false;
    }
    return;
  }
  act(a, a === "work" ? selected : i);
});
function showLab() {
  const product = { ...template, ...s.product };
  $("#history").hidden = true;
  $("#next").disabled = true;
  panel.innerHTML = `<small>PRODUCT STUDIO</small>
 <h3>Your launch page</h3>
 <button class="row" data-do="back">← Team</button>
 <form id="product">
 <label>Product name<input name="name" required maxlength="40"></label>
 <label>Headline<textarea name="pitch" required maxlength="140"></textarea></label>
 <label>Audience<input name="audience" maxlength="120" required></label>
 <label>Contact email (optional)<input name="email" type="email" maxlength="100"></label>
 <label>Palette<select name="theme"><option value="0">Lavender</option><option value="1">Lime</option><option value="2">Apricot</option></select></label>
 <iframe title="Live product preview" sandbox=""></iframe>
 <button type="submit">Save & return</button>
 <button type="button" class="row" id="export">Download HTML ↓</button></form>
 <div id="labtools"></div><p id="feedback" aria-live="polite"></p>`;
  panel.parentElement.scrollTop = 0;
  const f = $("#product"),
    fb = $("#feedback"),
    tools = $("#labtools");
  for (const field of ["name", "pitch", "audience", "email", "theme"])
    f.elements.namedItem(field).value = product[field];
  const values = () => Object.fromEntries(new FormData(f));
  const page = () => productPage(values());
  const preview = () => {
    $("#product iframe").srcdoc = page();
    fb.textContent = "";
  };
  f.oninput = preview;
  preview();
  f.onsubmit = (e) => {
    e.preventDefault();
    s = { ...s, product: values() };
    act("product");
  };
  $("#export").onclick = () => {
    if (!f.reportValidity()) return;
    const a = document.createElement("a");
    a.download = "launch.html";
    a.href = URL.createObjectURL(new Blob([page()], { type: "text/html" }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  };
  if (!ready()) {
    tools.textContent = cloud
      ? "For AI and page checks, connect from the team menu."
      : "Local edition · Preview and export work offline.";
    return;
  }
  const tool = (label, pending, run) => {
    const btn = document.createElement("button");
    btn.textContent = label;
    tools.append(btn);
    btn.onclick = async () => {
      if (!f.reportValidity()) return;
      btn.disabled = true;
      fb.textContent = pending;
      try {
        const msg = await run();
        fb.textContent = msg;
      } catch (error) {
        fb.textContent =
          (typeof error.data === "string" ? error.data : null) ||
          "Service unavailable. Check your preview code and partner configuration.";
      } finally {
        btn.disabled = false;
      }
    };
  };
  if (enabled.assemblyai)
    tool("Dictate headline · 6s", "Listening…", async () => {
      const field = f.elements.namedItem("pitch");
      field.value = (await voice()).slice(0, 140);
      preview();
      return "Review your transcription before saving.";
    });
  if (enabled.mastra) {
    if (enabled.firecrawl)
      tools.insertAdjacentHTML(
        "beforeend",
        '<label>Optional public reference<input id="ref" type="url" placeholder="https://…"></label>',
      );
    tool("Draft a headline with Leo", "Drafting…", async () => {
      const { name, pitch, audience } = values();
      const text = await brief(
        2,
        JSON.stringify({ name, pitch, audience }),
        $("#ref")?.value || "",
        s,
        true,
      );
      const btn = document.createElement("button");
      btn.textContent = "Apply suggestion";
      btn.onclick = () => {
        f.elements.namedItem("pitch").value = text.slice(0, 140);
        preview();
        btn.remove();
      };
      tools.querySelector(".apply")?.remove();
      btn.className = "apply";
      tools.append(btn);
      return text;
    });
  }
  if (enabled.daytona)
    tool("Check page in Daytona", "Running six HTML checks…", async () => {
      const results = await audit(page());
      return Object.entries(results)
        .map(([k, v]) => (v ? "✓ " : "✗ ") + k)
        .join("\n");
    });
  tools.insertAdjacentHTML(
    "afterbegin",
    "<p>Private tools send the relevant recording, brief, reference or HTML to the configured providers.</p>",
  );
}
