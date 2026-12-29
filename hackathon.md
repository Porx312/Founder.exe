# Hackathon log

- **Project:** Founder.exe
- **Event:** Build Break
- **What it does:** Run a pixel-art startup for seven days and hire a team to launch a simulated product.
- **Live app:** https://founder-exe-one.vercel.app
- **Repo:** https://github.com/Porx312/Founder.exe
- **Frontend:** Vercel
- **Convex deployment:** https://clever-gopher-518.convex.cloud
- **Components:** none
- **Partner stack:** convex, firecrawl, daytona, mastra, assemblyai, supermemory, sentry
- **Convex features:** schema, index, query, mutation, actions
- **Auth:** none
- **AI models:** google/gemini-3.1-flash-lite, universal-2 (optional)
- **Started:** 2026-12-28T23:51:00Z
- **Last updated:** 2026-12-29T01:02:01Z

## Partner evidence

- **Convex:** Indexed snapshot storage and private preview actions in convex/schema.js, convex/studio.js and convex/team.js. Tested snapshot operations with convex-test.
- **Firecrawl:** Optional reference page extraction via v2/scrape in convex/team.js.
- **Daytona:** Disposable Python sandbox checks HTML exported from Product Studio (convex/checks.js). The script is tested locally.
- **Mastra:** Role-specific Agent and generate call in convex/team.js.
- **AssemblyAI:** Recording in src/services.js and upload, transcription and polling in convex/team.js.
- **Supermemory:** Per-hire memory search and storage in convex/team.js.
- **Sentry:** Conditional browser SDK initialization in src/services.js.

## Build log

### 2026-12-29

Animated the office and daily standup. Added contextual team dialogue, an investor visit and a support desk upgrade. Motion follows device accessibility preferences.

### 2026-12-29

Added clickable hiring desks, optional daily delegation, inbox offers, launch waitlists, churn and daily cash forecasts. Existing runs gain defaults for new fields on load.

### 2026-12-29
Built a local single-player demo, original pixel characters, isometric office and judge-facing landing page. Added optional cloud code. Compiled both frontend configurations. External provider requests and live deployment remain unverified. The local demo uses deterministic rules.

### 2026-12-29
Replaced the splash screen with a playable office preview. Added Product Studio, editable and downloadable HTML, optional headline drafting with reference material, voice input, a read-only configuration query and an isolated HTML audit. Verified local desktop and mobile play, export and restore. Remote partner requests require configured credentials and are not represented as verified.

### 2026-12-29
Switched Mastra agents to Gemini 3.1 Flash-Lite. Added server-side reservation limits and disabled automatic model retries. Tested provider routing with a simulated Google response.

### StackLab · 2026-12-29

Added a separate infrastructure playground at /stacklab.html. The public simulation is local. Convex private rooms use studio:load and studio:commitLab with explicit revision checks. The optional architect uses team:ask and team:voice with separate memory tags, and checks:bench runs an isolated SQLite experiment. Local tests exercise the simulation, revision conflicts, generated layout checks and the SQLite script. Live external calls require private access.

### StackLab URL import · 2026-12-29

Added GitHub root detection, documentation text import, a review screen and optional AI layout generation. Verified a public repository import in Chromium. Gemini and Firecrawl import calls require private access and were not exercised against live providers.

### StackLab judge walkthrough · 2026-12-29

[Open the interactive demo](https://founder-exe-one.vercel.app/judges.html). The Redis outage and recovery use the same local simulation model as the full editor. The walkthrough separates the public demo from private partner integrations and links to the implementation and tests.

### StackLab repository analysis · 2026-12-29

Added a live repository scan, source links, a dependency diagram and an editable read model. Imports and route matches are static clues. Simulated traffic stays separate from optional service integrations.
