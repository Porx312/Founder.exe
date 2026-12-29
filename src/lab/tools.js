import { cloud, capabilities, call, voice } from "../services";
import { valid, cache, diagnosis, plan, simulate } from "./model";
const $ = (q) => document.querySelector(q);
let client,
  room = localStorage.labRoom || "",
  remote = null,
  revision = 0,
  stop;
const checked = cloud ? capabilities().catch(() => ({})) : Promise.resolve({});
export function labTools({ dialog, btn, esc, g, result, replace, log }) {
  const bottleneck = diagnosis(g, result),
    example = g.nodes.find((n) => cache(n.k)),
    hit = example?.up ? example.hit : 0;
  dialog(
    "Lab tools",
    `<strong>Local analysis</strong><p>${esc(bottleneck)}</p>
 <details><summary>How the simulation works</summary><p>Drag a right port onto a node, or use Connect output. On phones the output is at the bottom. Click a line to disconnect it. Use Inject fault to stop a service.</p>
 The model splits reads evenly. Balancers skip offline replicas. Offline caches pass through. Stores and cache hits finish reads. There is no queue or retry. Latency uses base time × (1 + 3 × utilization⁴), capped at 4× per node. The timeline samples once per second.</details>
 <p id="flags">Checking Convex…</p>
 <div id="connected" hidden>
 <p>Private preview · Tools use the configured providers only when requested. Never share credentials or private data in your graph or brief.</p>
 <label>Preview code<input id="access" type="password" autocomplete="off"></label>
 ${btn("logout", "Forget code")}
 <details open><summary>Ask an architect · Mastra + Gemini</summary>
 <p>Shares the question and topology. Supermemory can recall and store your questions and replies.</p>
 <textarea id="question" rows="2" maxlength="400">What should I change to survive a database outage?</textarea>
 <label id="refRow">Public HTTPS reference · Firecrawl<input id="ref" type="url" placeholder="Optional documentation URL"></label>
 ${btn("dictate", "Dictate with AssemblyAI · 6 seconds")}${btn("ask", "Analyze this layout", "primary")}${btn("draft", "Generate layout from prompt")}</details>
 <details id="daytona"><summary>Daytona · Run a SQLite experiment</summary>
 <p>Compare ${g.rps} in-memory SQLite lookups with skipping ${hit}% of reads, based on the first cache. This is a separate sandbox experiment, not a PostgreSQL benchmark. Uses one shared demo credit.</p>${btn("runBench", "Start isolated test")}</details>
 <details><summary>Convex · Live room</summary>
 <p>Publish a snapshot or join with a room ID and the private code. Updates arrive live. Review the revision before loading it.</p>
 <input id="room" placeholder="Room ID or blank for new" value="${esc(room)}">
 ${btn("join", "Join or create room")}<div id="session" hidden><p id="rev"></p>${btn("publish", "Publish current layout")}${btn("pull", "Load latest revision")}</div></details>
 </div><div id="reply" role="status"></div>`,
  );
  const fb = $("#reply"),
    panel = $("#connected"),
    flags = $("#flags"),
    key = $("#access"),
    q = $("#question"),
    url = $("#ref"),
    roomField = $("#room");
  key.value = sessionStorage.code || "";
  checked.then((f) => {
    flags.textContent =
      (!cloud
        ? "Local build"
        : f.preview === undefined
          ? "Convex unavailable"
          : f.preview
            ? "Convex connected · private tools"
            : "Convex connected · private tools disabled") +
      (import.meta.env.VITE_SENTRY_DSN ? " · Sentry configured" : "");
    panel.hidden = !f.preview;
    if (!panel.isConnected) return;
    $("#draft").hidden = $("#ask").hidden = !f.mastra;
    $("#dictate").hidden = !f.assemblyai;
    $("#refRow").hidden = !f.firecrawl;
    $("#daytona").hidden = !f.daytona;
  });
  $("#logout").onclick = () => {
    sessionStorage.removeItem("code");
    key.value = "";
    stop?.();
    remote = null;
    $("#session").hidden = true;
    fb.textContent = "Disconnected.";
  };
  const action = (id, label, handler) => {
    const b = $("#" + id);
    b.onclick = async () => {
      if (!key.value) {
        key.focus();
        fb.textContent = "Enter your private preview code.";
        return;
      }
      sessionStorage.code = key.value;
      b.disabled = true;
      fb.textContent = label + "…";
      try {
        const msg = await handler();
        fb.textContent = msg;
        log(label + " · complete");
      } catch (e) {
        fb.textContent =
          typeof e.data === "string"
            ? e.data
            : "Request failed. Check access, network, quota or room revision.";
        log(label + " · failed");
      } finally {
        b.disabled = false;
        if (fb.isConnected) fb.scrollIntoView({ block: "nearest" });
      }
    };
  };
  action("dictate", "AssemblyAI transcription", async () => {
    q.value = (await voice()).slice(0, 400);
    return "Transcribed. Edit the question before analysis.";
  });
  action("ask", "Mastra analysis", async () => {
    const lab = JSON.stringify({
      nodes: g.nodes.map(({ x, y, ...n }) => ({
        ...n,
        in: Math.round(result.stats[n.id].in),
        lost: Math.round(result.stats[n.id].loss),
      })),
      edges: g.edges,
      rps: g.rps,
    });
    const r = await call("action", "team:ask", {
      role: 0,
      text: q.value,
      url: url.value,
      stats: "StackLab",
      lab,
    });
    return (
      r.answer +
      "\n\nMastra + Gemini ✓" +
      (r.reference ? " · Firecrawl ✓" : "") +
      (r.recalled ? " · Supermemory recalled " + r.memories : "") +
      (r.stored ? " · Memory saved" : "")
    );
  });
  action("draft", "Mastra layout draft", async () => {
    const r = await call("action", "team:ask", {
      role: 0,
      text: q.value,
      url: url.value,
      stats: "StackLab draft",
      lab: "New layout",
    });
    let layout;
    try {
      layout = plan(r.answer);
    } catch {
      return "The generated layout was invalid. Try a simpler prompt with clients, two API replicas and a database.";
    }
    if (!fb.isConnected) return "Draft ready";
    const stats = simulate(layout);
    $("#applyDraft")?.remove();
    fb.insertAdjacentHTML(
      "afterend",
      btn("applyDraft", "Open draft on canvas", "primary"),
    );
    $("#applyDraft").onclick = () => replace(layout);
    return (
      "Mastra + Gemini · " +
      layout.rps +
      " req/s · " +
      layout.nodes.map((n) => n.name).join(" / ") +
      " · " +
      stats.error.toFixed(1) +
      "% errors. Undo restores your previous layout."
    );
  });
  action("runBench", "Daytona experiment", async () => {
    const { direct, cached } = await call("action", "checks:bench", {
      rps: g.rps,
      hit,
    });
    return (
      "Direct · " +
      direct.reads +
      " reads in " +
      direct.elapsed +
      " ms\nWith hits · " +
      cached.reads +
      " reads in " +
      cached.elapsed +
      " ms"
    );
  });
  const status = $("#rev"),
    session = $("#session"),
    pull = $("#pull");
  action("join", "Convex room", async () => {
    const { ConvexClient } = await import("convex/browser");
    client ??= new ConvexClient(import.meta.env.VITE_CONVEX_URL);
    stop?.();
    remote = null;
    revision = 0;
    session.hidden = true;
    room = roomField.value.trim() || crypto.randomUUID();
    roomField.value = room;
    const args = { studio: room, code: key.value };
    const read = (value) => {
      const data = value ? JSON.parse(value) : null;
      if (data && !valid(data.layout)) throw Error("Invalid room");
      remote = data;
      pull.disabled = !data;
      status.textContent = data
        ? "Revision " +
          data.revision +
          " · " +
          data.layout.title +
          " · " +
          data.layout.nodes.length +
          " nodes"
        : "Empty room";
    };
    const first = await client.query("studio:load", args);
    if (!session.isConnected) return "Closed";
    read(first);
    localStorage.labRoom = room;
    session.hidden = false;
    stop = client.onUpdate(
      "studio:load",
      args,
      (value) => {
        read(value);
      },
      () => {
        session.hidden = true;
        fb.textContent = "Subscription failed.";
      },
    );
    $("#modal").addEventListener("close", () => stop?.(), { once: true });
    return "Connected to room " + room;
  });
  action("publish", "Convex publish", async () => {
    if (roomField.value !== room) return "Join this room first.";
    if (
      remote &&
      revision !== remote.revision &&
      sessionStorage.getItem("roomRev:" + room) !== String(remote.revision)
    )
      return "A newer revision exists. Load it before publishing.";
    const id = room;
    revision = await client.mutation("studio:commitLab", {
      studio: id,
      code: key.value,
      revision: remote?.revision || 0,
      snapshot: JSON.stringify(g),
    });
    sessionStorage.setItem("roomRev:" + id, revision);
    return "Published revision " + revision;
  });
  pull.onclick = () => {
    if (remote) {
      sessionStorage.setItem("roomRev:" + room, remote.revision);
      replace(remote.layout);
    }
  };
}
