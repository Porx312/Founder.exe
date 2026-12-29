import "./style.css";
import { scene, pauseScene } from "./scene";
import { bot, person } from "./art";
import {
  team,
  initial,
  move,
  upgrade,
  options,
  free,
  suggest,
  forecast,
  score,
  eventFor,
  visiting,
  canExpand,
  supportPrice,
} from "./game";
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
  if (validRun(prev)) s = upgrade(prev);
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
  $("#next").disabled = true;
  panel.parentElement.scrollTop = 0;
  panel.innerHTML =
    '<h3>Start over?</h3>Your current run will be erased.<button data-do="reset">Start from day 1</button><button data-do="back">Cancel</button>';
};
$("#next").onclick = () => {
  if (s.end) return;
  const f = forecast(s);
  const idle = team.filter((_, i) => free(s, i)).length;
  const warnings = [
    !s.sent && s.build >= 2 ? "The product is ready to launch." : "",
    eventFor(s) ? "Today’s offer will expire." : "",
    idle ? idle + " unused tasks will expire." : "",
    s.cash + f.net <= 0 ? "You will go bankrupt." : "",
    !s.staff.some(Boolean) ? "Your office is empty." : "",
  ].filter(Boolean);
  if (!warnings.length) return act("next");
  panel.innerHTML =
    "<small>DAY " +
    s.day +
    " / 7</small><h3>Close the office?</h3><p>" +
    warnings.join(" ") +
    "</p><p>After payroll · " +
    fmt(s.cash + f.net) +
    '</p><button data-do="back">Back to work</button><button class="row" data-do="next">End day anyway →</button>';
  panel.parentElement.scrollTop = 0;
  $("#next").disabled = true;
};
let saving = Promise.resolve();

office.addEventListener("close", pauseScene);
function act(a, i) {
  if (a === "reset") s = initial();
  else s = move(s, a, i);
  selected = -1;
  try {
    localStorage.founder1 = JSON.stringify(s);
  } catch {}
  render(a);
  if (ready()) {
    const snapshot = s;
    saving = saving
      .then(() => save(snapshot))
      .catch(() => ($("#status").textContent = "Local save only"));
  }
}
const fmt = (n) => "$" + n.toLocaleString("en-US");
function render(action) {
  $("#day").textContent = s.day;
  office.scrollTop = 0;
  $("#money").textContent = fmt(s.cash);
  $("#users").textContent = s.users + " / 20 clients";
  $("#next").disabled = !!s.end;
  $("#next").textContent = s.day === 7 ? "Finish →" : "End day →";
  $("#status").textContent = ready() ? "Cloud enabled" : "Saved locally";
  $("#history").hidden = false;
  $("#next").disabled = !!s.end;
  $("#history").textContent = s.log.slice(1, 4).join("\n");
  scene(s, action);
  const f = forecast(s),
    gain = (n) => (n >= 0 ? "+" : "−") + fmt(Math.abs(n));
  const event = eventFor(s);
  const idle = team.filter((_, i) => free(s, i)).length;
  const canLaunch = !s.sent && s.build >= 2;
  const title =
    s.end ||
    (canLaunch
      ? "Ready to launch"
      : s.sent
        ? s.users - f.lost >= 20
          ? "Keep your clients"
          : "Reach 20 clients"
        : "Ship two features");
  $("#week").innerHTML = Array.from(
    { length: 7 },
    (_, i) =>
      '<i class="' +
      (i < s.day - 1 ? "past" : i === s.day - 1 ? "now" : "") +
      '"></i>',
  ).join("");
  $("#studioName").textContent = String(
    s.product?.name || (s.support ? "Studio + Support" : "First office"),
  ).slice(0, 40);
  $("#notice").textContent = s.log[0];
  $("#desks").innerHTML = s.end
    ? ""
    : team
        .map(([name, job], i) =>
          s.staff[i]
            ? ""
            : `<button aria-label="View ${name}, ${job}" data-do="select" data-i="${i}">＋</button>`,
        )
        .join("");
  $("#forecast").innerHTML = s.end
    ? "Final score <b>" + score(s) + " pts</b>"
    : `<span>${s.funding === "accepted" ? "Sales (75%)" : "Sales"} <b>${fmt(f.sales)}</b></span><span>Costs <b>${fmt(f.cost)}</b></span><span>Tonight <b class="${f.net < 0 ? "minus" : "plus"}">${gain(f.net)}</b></span>`;
  $("#forecast").title = "Sales after lost clients, less payroll and $250 rent";
  const summary = `<small>DAY ${s.day} / 7 &nbsp; · &nbsp; ${s.sent ? "LIVE" : "PROTOTYPE"}</small><h3>${title}</h3>
  <progress aria-label="Goal progress" max="${s.sent ? 20 : 2}" value="${s.sent ? s.users : s.build}"></progress>
  <div class="metrics"><span>${s.build} features</span><span>${s.design} design</span><span>${s.sent ? s.users + " clients" : s.waiting + " waiting"}</span><span class="${s.bugs ? "minus" : ""}">${s.bugs} bugs</span></div>
  ${s.bugs && !s.end ? '<p class="risk">' + (s.support ? "Support covers 2 bugs. " : "Each bug costs one client per day. ") + " " + f.lost + " at risk tonight.</p>" : ""}`;
  const labButton =
    '<button class="lab" data-do="lab">✳ Product studio ↗</button>';
  const back = '<button class="row" data-do="back">← Team</button>';
  panel.parentElement.scrollTop = 0;
  if (s.end) {
    let best = score(s);
    try {
      best = Math.max(best, Number(localStorage.founderBest) || 0);
      localStorage.founderBest = String(best);
    } catch {}
    panel.innerHTML =
      summary +
      `<div class="result">${score(s)} pts · Best ${best}</div><p>${s.users} clients · ${fmt(s.cash)} remaining</p>
    <p>${s.cash <= 0 ? "Try freelance work before payroll." : !s.sent ? "Build twice with Alex and click Launch." : s.users < 20 ? "Grow the waitlist early and fix bugs before closing each day." : "Your startup survived its first week!"}</p>
    <button data-do="reset">Play again</button>` +
      labButton;
    return;
  }
  if (selected < 0) {
    const opportunity = event
      ? `<div class="offer"><small>INBOX · TODAY ONLY</small><h4>${event.title}</h4><p>${event.body}</p><div>${event.options.map((o, k) => `<button data-do="choice" data-i="${k}" ${o.disabled ? "disabled" : ""}>${o.name}<em>${o.impact || "No bugs to fix"}</em></button>`).join("")}</div></div>`
      : "";
    const hint =
      !s.staff[0] && !s.sent
        ? "Hire Alex to start building."
        : canLaunch
          ? "Your waitlist joins when you launch."
          : !s.sent
            ? "Assign Alex one feature per day."
            : !s.staff[2]
              ? "Hire Leo to find customers."
              : idle
                ? "Choose tasks or delegate to the team."
                : "All tasks done. Review tonight’s numbers.";
    panel.innerHTML =
      summary +
      `<p class="hint">${hint}</p>` +
      (canLaunch
        ? '<button class="lab" data-do="launch">Launch product ↗</button>'
        : "") +
      (visiting(s)
        ? '<button class="row visit" data-do="pitch">◆ Investor visiting · $3,000 →</button>'
        : "") +
      opportunity +
      team
        .map(
          ([n, j, c], i) =>
            `<button class="row hire" data-do="${s.staff[i] ? "select" : "hire"}" data-i="${i}">${person(i)}<div><b>${n}</b><em>${s.staff[i] ? (free(s, i) ? options(s, i)[suggest(s, i)].label : j) : j}</em></div><span>${!s.staff[i] ? "Hire $" + c + "/d" : free(s, i) ? "Task →" : "Done ✓"}</span></button>`,
        )
        .join("") +
      (idle
        ? `<button data-do="delegate">Delegate ${idle} task${idle === 1 ? "" : "s"} ▶</button>`
        : "") +
      (s.sent
        ? s.support
          ? '<p class="hint">Support desk · protects 2 clients nightly</p>'
          : `<button class="row" data-do="expand" ${canExpand(s) ? "" : "disabled"}>Add support desk · ${fmt(supportPrice)}<em>${s.users < 10 ? "Unlock at 10 clients" : "Protect up to 2 clients every night"}</em></button>`
        : "") +
      labButton +
      (cloud
        ? '<button class="row" data-do="connect">Cloud access</button>'
        : "");
  } else {
    const [n, j, c, , d] = team[selected];
    panel.innerHTML =
      `<small>${j} / $${c} per day</small><h3>${n}</h3><p>${d}</p>` +
      (!s.staff[selected]
        ? `<button data-do="hire" data-i="${selected}">Hire ${n} · $${c}/day</button>`
        : free(s, selected)
          ? options(s, selected)
              .map(
                (o, k) =>
                  `<button class="task ${k === suggest(s, selected) ? "recommended" : ""}" data-do="${k ? "alt" : "work"}" ${o.disabled ? "disabled" : ""}>${o.label}${k === suggest(s, selected) ? " ★" : ""}<em>${o.disabled ? "Unavailable" : o.impact}</em></button>`,
              )
              .join("") + "<p>★ Team recommendation · one task per day</p>"
          : '<p id="completed"></p>') +
      back +
      (s.staff[selected] && cloud && enabled.mastra && enabled.preview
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
    if ($("#completed"))
      $("#completed").textContent =
        "✓ " + (s.tasks[selected] || "Task complete") + " · Back tomorrow.";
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
  if (a === "pitch" && visiting(s)) {
    office.scrollTop = 0;
    scene(s, "pitch");
    panel.innerHTML =
      '<small>DAY 3 ONLY · INVESTOR</small><h3>Meet Sam</h3><p>“I can cover two days of full payroll and rent. In return, I want 25% of your sales through day seven.”</p><p>Get $3,000 now. Keep $75 per client each night instead of $100, starting tonight. At 24 paying clients every night for five nights, Sam gets exactly $3,000 back.</p><button data-do="accept">Accept $3,000</button><button class="row" data-do="decline">Stay independent</button><button class="row" data-do="back">Decide later today</button>';
    panel.parentElement.scrollTop = 0;
    return;
  }
  if (a === "delegate") {
    office.scrollTop = 0;
    scene(s, "meeting");
    let plan = s,
      rows = "";
    for (let j = 0; j < 3; j++) {
      if (!free(plan, j)) continue;
      const k = suggest(plan, j),
        o = options(plan, j)[k];
      rows +=
        '<div class="row plan">' +
        person(j) +
        "<div>" +
        team[j][0] +
        " · " +
        o.label +
        "<em>" +
        o.impact +
        "</em></div></div>";
      plan = move(plan, k ? "alt" : "work", j);
    }
    panel.innerHTML =
      "<small>DAILY STANDUP</small><h3>Team plan</h3>" +
      rows +
      '<p>The team picks tasks based on bugs, cash and launch progress. No AI credits used.</p><button data-do="approve">Run this plan ▶</button><button class="row" data-do="back">Change tasks</button>';
    panel.parentElement.scrollTop = 0;
    return;
  }
  if (a === "approve") {
    act("delegate");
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
    await saving;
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
      s = upgrade(recovered);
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
    await saving;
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
  act(a, a === "work" || a === "alt" ? selected : i);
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
