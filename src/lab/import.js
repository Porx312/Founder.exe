import { call, cloud } from "../services";
import { scan, summaries } from "./scan";
import { activity, scanReview } from "./explorer";
import { parseSource, documentation, generate } from "./source";
import { simulate, kinds } from "./model";
import { icon } from "./art";
const $ = (q) => document.querySelector(q);
export function importer({ dialog, btn, esc, replace }, first = false) {
  dialog(
    "Start from a link",
    `
 <form id="sourceForm">
 <p>Trace imports and service calls in up to 48 files from a public GitHub repository, or use a documentation page.</p>
 <label>GitHub repository or docs URL<input id="sourceURL" type="url" inputmode="url" maxlength="500" placeholder="https://github.com/owner/project" autocomplete="off"></label>
 <div class="examples"><button type="button" id="example">Try Founder.exe ↗</button><button type="button" id="paste">Paste docs</button></div>
 <textarea id="pasted" rows="5" maxlength="30000" hidden placeholder="Paste public architecture notes here"></textarea>
 <details id="aiMode" ${cloud ? "" : "hidden"}><summary>Refine with AI · optional</summary>
 <label class="check"><input type="checkbox" id="useAI"> Use Gemini + Mastra</label>
 <div id="private" hidden>Uses one shared credit. Sends dependency names, connection summaries and public documentation excerpts to Gemini. If the browser can’t read a docs page, Firecrawl will fetch its URL. Keep secrets out.
 <label>Private preview code<input id="secret" type="password" autocomplete="off"></label></div>
 </details>
 <div id="progress" role="status"></div>
 <button class="primary" id="analyze">Generate architecture →</button>
 </form><div id="review"></div>
 ${first ? btn("skip", "Explore the ProjectD demo") : ""}
 `,
  );
  const form = $("#sourceForm"),
    url = $("#sourceURL"),
    paste = $("#pasted"),
    toggle = $("#paste"),
    status = $("#progress"),
    review = $("#review"),
    ai = $("#useAI"),
    access = $("#secret"),
    go = $("#analyze"),
    modal = $("#modal");
  const controller = new AbortController();
  modal.addEventListener("close", () => controller.abort(), { once: true });
  if (first) $("#skip").onclick = () => modal.close();
  access.value = sessionStorage.code || "";
  ai.onchange = () => {
    $("#private").hidden = !ai.checked;
  };
  url.type = "text";
  $("#example").onclick = () => {
    paste.hidden = true;
    toggle.textContent = "Paste docs";
    url.disabled = false;
    url.value = "https://github.com/Porx312/Founder.exe";
    url.focus();
  };
  toggle.onclick = () => {
    paste.hidden = !paste.hidden;
    url.disabled = !paste.hidden;
    toggle.textContent = paste.hidden ? "Paste docs" : "Use a link";
    (paste.hidden ? url : paste).focus();
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const useAI = cloud && ai.checked;
    if (useAI && !access.value) {
      status.textContent = "Enter a preview code or switch off AI.";
      $("#aiMode").open = true;
      access.focus();
      return;
    }
    let source;
    try {
      source = paste.hidden
        ? parseSource(url.value)
        : { title: "Architecture notes" };
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    const input = paste.hidden ? "" : paste.value.trim();
    if (!source.url && !input) {
      status.textContent = "Paste some architecture notes first.";
      return;
    }
    const signal = controller.signal;
    const inputs = [...form.elements].filter((el) => !el.disabled);
    inputs.forEach((el) => (el.disabled = true));
    go.textContent = "Reading source…";
    review.innerHTML = "";
    let files = [],
      scanState,
      message = "",
      r = null;
    try {
      if (input) files = [{ name: "Notes", text: input }];
      else if (source.repo) {
        scanState = await scan(source.repo, signal, (state) =>
          activity(status, state),
        );
        files = summaries(scanState);
        if (!scanState.loaded.length)
          throw Error(
            "No readable files. Check the public repository URL or paste the README. Private repositories are unsupported.",
          );
      } else {
        status.textContent = "Reading documentation…";
        try {
          files = await documentation(source.url, signal);
        } catch {
          if (!useAI)
            throw Error(
              "This page could not be read directly. Paste its text" +
                (cloud ? " or enable AI to retry via Firecrawl." : "."),
            );
        }
      }
      if (signal.aborted) return;
      if (useAI) {
        status.textContent = files.length
          ? "Reviewing components with Gemini…"
          : "Reading with Firecrawl and Gemini…";
        sessionStorage.code = access.value;
        const refs =
          scanState?.report?.rows
            .map((r) => r.a + " -> " + r.b + " via " + r.refs[0].reason)
            .join("\n") || "";
        const excerpts = (
          refs +
          "\n" +
          files
            .map(
              (f) =>
                f.name +
                "\n" +
                f.text.slice(0, Math.floor(6000 / files.length)),
            )
            .join("\n")
        )
          .trim()
          .slice(0, 6400);
        try {
          r = await call("action", "team:ask", {
            role: 0,
            text: "Model the architecture described by the attached source. Use only relevant infrastructure. Assume 500 req/s unless specified.",
            lab: excerpts || "Documentation link",
            url: files.length || source.repo ? "" : source.url,
            stats: "StackLab import",
          });
          if (r.referenceText)
            files = [{ name: "Firecrawl", text: r.referenceText }];
        } catch (err) {
          const reason =
            typeof err.data === "string"
              ? err.data
              : "Check your code, quota or source.";
          if (!files.length && !scanState?.report)
            throw Error(
              "Cloud import failed. " +
                reason +
                " You can paste the text instead.",
            );
          message = "AI unavailable. " + reason + " Showing local detection.";
        }
      }
      if (signal.aborted) return;
      if (scanState?.report) {
        let guessed, draft;
        try {
          guessed = generate(source.title, files).graph;
        } catch {}
        if (r?.answer)
          try {
            draft = generate(source.title, files, r.answer).graph;
          } catch {
            message = "Invalid AI layout. Showing local results.";
          }
        form.hidden = true;
        scanReview(scanState, review, replace, draft, guessed);
        if (message) review.prepend(document.createTextNode(message));
        $("#editSource").onclick = () => {
          $("#title").textContent = "Start from a link";
          form.hidden = false;
          status.innerHTML = "";
          review.innerHTML = "";
          modal.scrollTop = 0;
        };
        status.innerHTML = "";
        modal.scrollTop = 0;
        return;
      }
      if (scanState?.rootOnly)
        message =
          "Partial scan · GitHub tree unavailable. Root files only. " + message;
      let parsed;
      try {
        parsed = generate(source.title, files, r?.answer);
      } catch (err) {
        if (!r) throw err;
        message = "AI returned an unusable layout. Showing local detection.";
        parsed = generate(source.title, files);
      }
      const preview = (parsed, includeReadme = false) => {
        const { graph, found, optional } = parsed,
          sim = simulate(graph);
        const rows = graph.nodes
          .map((n) => {
            const match = found[n.k];
            return `<div class="finding"><i style="color:${kinds[n.k][3]}">${icon(n.k)}</i><b>${esc(n.name)}</b><span>${match ? esc(match.file + " · " + match.term) : "Inferred"}</span></div>`;
          })
          .join("");
        form.hidden = true;
        review.innerHTML = `<strong>${esc(graph.title)}</strong><p>${esc(message || (r ? "Gemini draft" : "Local detection · no AI credits"))}</p>
 <div class="found">${rows}</div>
 ${
   Object.keys(optional).length
     ? `<label class="readmeExtra"><input type="checkbox" id="includeDoc" ${includeReadme ? "checked" : ""}> Include README-only mentions · ${esc(
         Object.values(optional)
           .map((x) => x.name)
           .join(", "),
       )}</label>`
     : ""
 }
 <p>${graph.edges.length} connections · ${graph.rps} req/s · ${sim.error.toFixed(1)}% simulated errors</p>
 <p>Matches show terms in the source. Roles, replicas, connections, load and capacity are estimates. Check them against your deployment.</p>
 <small>Read · ${esc(files.map((f) => f.name).join(", "))}</small>
 ${btn("applySource", "Open simulation →", "primary")}${btn("editSource", "Change source")}`;
        if ($("#includeDoc"))
          $("#includeDoc").onchange = (e) =>
            preview(
              generate(source.title, files, null, e.target.checked),
              e.target.checked,
            );
        $("#applySource").onclick = () => replace(graph);
        $("#editSource").onclick = () => {
          $("#title").textContent = "Start from a link";
          form.hidden = false;
          review.innerHTML = "";
          status.textContent = "";
        };
        modal.scrollTop = 0;
      };
      preview(parsed);
    } catch (error) {
      status.textContent = error.message;
    } finally {
      go.textContent = "Generate architecture →";
      inputs.forEach((el) => (el.disabled = false));
    }
  };
}
