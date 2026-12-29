# Hackathon log

- **Project:** Founder.exe
- **Event:** Build Break
- **What it does:** Run a pixel-art startup for seven days and hire a team to launch a simulated product.
- **Live app:** not deployed
- **Repo:** https://github.com/Porx312/Founder.exe
- **Frontend:** not deployed
- **Convex deployment:** not deployed
- **Components:** none
- **Partner stack:** convex, firecrawl, mastra, assemblyai, supermemory, sentry
- **Convex features:** schema, index, query, mutation, actions
- **Auth:** none
- **AI models:** openai/gpt-4o-mini, universal-2 (optional)
- **Started:** 2026-12-28T23:51:00Z
- **Last updated:** 2026-12-28T23:57:00Z

## Partner evidence

- **Convex:** Indexed snapshot storage and private preview actions in convex/schema.js, convex/studio.js and convex/team.js. Tested snapshot operations with convex-test.
- **Firecrawl:** Optional reference page extraction via v2/scrape in convex/team.js.
- **Mastra:** Role-specific Agent and generate call in convex/team.js.
- **AssemblyAI:** Recording in src/services.js and upload, transcription and polling in convex/team.js.
- **Supermemory:** Per-hire memory search and storage in convex/team.js.
- **Sentry:** Conditional browser SDK initialization in src/services.js.

## Build log

### 2026-12-29
Built a local single-player demo, original pixel characters, isometric office and judge-facing landing page. Added optional cloud code. Compiled both frontend configurations. External provider requests and live deployment remain unverified. The local demo uses deterministic rules.
