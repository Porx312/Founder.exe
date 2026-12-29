# Founder.exe

A seven-day startup simulator for Convex Build Break. English interface. The demo is self-contained and uses simulated money, customers and product launches.

## Play

Use Node 22.12+ or 24. Run `npm ci`, then `npm run dev`. Use `npm test` for game rules and Convex database tests. Run `npm run build` for a static dist directory. The supplied offline HTML is the local edition. Rebuild it on Linux with `mkdir -p /mnt/data && python offline.py` after a local build without VITE variables.

Hire Alex and build two features to launch. Choose tasks at each desk or preview the team’s suggestions with **Delegate** and approve them with **Run this plan**. Suggestions use local rules and consume no AI credits. Mia can improve conversion or earn cash. Leo can collect signups ahead of launch and sell afterwards. Check your inbox on days 2, 4 and 6. Each unresolved bug costs one customer before daily revenue is collected. Finish day seven with at least 20 clients and positive cash. Exit preserves local progress. Restart clears the current game after confirmation.

On day three, click Sam to consider a $3,000 advance for 25% of remaining sales. At 10 clients, spend $1,400 on a support desk to prevent up to two losses each night. Team conversations use local game state. Enable reduced motion on your device for a static office.

## Optional connected edition for a private demo

1. Run `npx convex dev` with a separate development project. Set VITE_CONVEX_URL in .env.local to the deployment URL if needed. Restart Vite after changing client settings.
2. In the Convex dashboard set PREVIEW_CODE to a long random private code. Keep all service keys on the server. Use GOOGLE_GENERATIVE_AI_API_KEY for Mastra (Gemini 3.1 Flash-Lite), SUPERMEMORY_API_KEY for persistent notes, FIRECRAWL_API_KEY for optional public HTTPS references, ASSEMBLYAI_API_KEY for voice input. For browser monitoring set VITE_SENTRY_DSN locally and rebuild.
3. In the office open Cloud access. Enter the private code and save or restore the current browser's snapshot. Click a hired character to ask for advice. Recording needs localhost or HTTPS and microphone permission. Voice sends six seconds to AssemblyAI. Submitting a brief sends text and game stats to the model. Optional references and notes use Firecrawl and Supermemory. Do not send sensitive information. Memory follows this browser and employee across runs. Reset does not erase provider data.
4. The preview code is shared access for trusted testers only. Before a public cloud launch, add per-user authentication and authorization, quotas, consent, data deletion and server-validated gameplay. Browser state is authoritative for this prototype. Keep paid endpoints disabled for untrusted traffic. The demo has no real financial transactions, autonomous coding or multiplayer.

## Submission checklist

Test the partner actions with live keys and verify saves. Publish the project and demo only after review. Fill in the repo, deployment and app fields in hackathon.md. Check the current event submission instructions. No registration or hackathon submission is automated.

## Assets

Original generated office and cloud backgrounds, custom SVG logo and sprites. Fonts via Fontsource under their bundled licenses. No external game assets.

## Product Studio and Vercel

Open Product Studio from the team menu. Edit the example, preview it and download a static page. Save & return keeps the draft with this run. The exported page is a separate file and is never published automatically.

The Vite build recognizes VITE_CONVEX_URL, NEXT_PUBLIC_CONVEX_URL or CONVEX_URL and a public client DSN in VITE_SENTRY_DSN, NEXT_PUBLIC_SENTRY_DSN, PUBLIC_SENTRY_DSN or SENTRY_DSN. Use npm run build on Vercel. When VERCEL_ENV is production and a dedicated CONVEX_DEPLOY_KEY exists, the build also deploys the Convex functions. Otherwise deploy functions separately. Never prefix private keys with VITE_.

Only share PREVIEW_CODE with trusted testers. Product Studio can send the typed headline and audience to Mastra with optional Firecrawl and Supermemory context. Recordings use AssemblyAI. Add DAYTONA_API_KEY on Convex to run a structural HTML audit. The preview code grants access to paid actions. The audit uploads the current page including any contact address. The Python process checks metadata and markup without running user code. The key indicators are configuration checks, not service health checks. Use Python 3 for the local audit test. The browser does not need Python.

If Convex deployment fails, the build prints a warning and publishes a local-only game. Run npm run deploy:convex with an authenticated project to troubleshoot the backend separately.

### Vercel resource token 404

In Production the build prefers a dedicated production deployment key. If the Vercel integration manages CONVEX_DEPLOY_KEY, set FOUNDER_CONVEX_DEPLOY_KEY in the Vercel project's Production environment with the deployment key generated for this project's Convex production deployment. Never put that key into any public Vite variable. Without a production key the CLI uses the integration's OIDC exchange. A 404 there means Vercel did not issue a resource token. Check the linked resource on this Vercel project or use the dedicated key and redeploy.

AI requests require PREVIEW_CODE. Use an unbilled Gemini project with free-tier access. The shared demo caps attempts at 4 per UTC minute, 20 per UTC day and 10 per browser studio per UTC day. These limits are independent of provider billing and quotas. Voice, research, memory and sandbox services have separate usage policies. No fallback to another model provider.

## StackLab

[Interactive judge walkthrough](https://founder-exe-one.vercel.app/judges.html) · Stop Redis, scale PostgreSQL and open the resulting layout in the editor. No account or preview code is required.

Open [StackLab](https://founder-exe-one.vercel.app/stacklab.html) or visit /stacklab.html in the Vite dev server. The original game stays on the root route. StackLab is a local read-traffic model with optional private connected tools. ProjectD is an illustrative scenario, with synthetic metrics and no access to production systems.

1. Choose ProjectD, then Inject fault → Stop Redis. Database demand goes from 540 to 1,800 requests/sec. 1,100 requests/sec fail.
2. Click PostgreSQL and set capacity to 2,000. Observe recovery, then restore Redis. Try stopping one API replica.
3. Choose Blank canvas, add Clients, API and a store. Connect each output to its destination. Select any line to remove it. Share a snapshot or export JSON. Snapshot links contain the layout in the URL fragment. Keep secrets out of all fields.

The graph accepts up to 32 nodes and 80 directed edges without cycles. Node capacity is a hard limit. Non-balancer nodes split evenly across all outgoing edges. Balancers skip offline children. Offline caches pass traffic downstream. Requests finish at stores or cache hits. Mean latency covers successful requests only. The model omits queues, timeouts, replication, retries and bandwidth. Pause freezes the timeline while allowing estimates for edits.

Lab tools uses the same server configuration as the game. With a trusted preview code, ask Mastra and Gemini for advice or generate a validated topology from a prompt. AssemblyAI transcribes optional voice prompts. Firecrawl can supply a reference. Supermemory uses a separate StackLab tag. Convex rooms use explicit publish and pull with revision checks. Daytona runs a fixed Python SQLite experiment in isolation and shares the demo quota with AI calls. It does not benchmark the simulated services. Keep the code private and use only non-sensitive sample data.

### Import a StackLab architecture

Use Import URL for a public GitHub repository root, a Markdown file, or a public HTTPS documentation page. The browser indexes the public default branch, then reads up to 48 prioritized files (150 KB each), skipping generated directories and tests. The live scan shows pending reads, completed files and failures. If the tree is unavailable, the importer falls back to root manifests and README. It never installs or executes the repository. Review the draft before opening it. Every route, capacity, role and traffic rate is a simulation assumption.

If cross-origin access fails, use Paste docs or enable private AI refinement. That mode sends public excerpts to Gemini through Mastra, with Firecrawl for inaccessible documentation links. Import requests skip Supermemory. Avoid secrets, signed links and private URLs. Imported diagrams use the same local persistence, undo and snapshot features as manual diagrams.


The Source map groups static relationships by folder. It links supported imports, matching HTTP paths, Convex calls, provider references and Compose dependencies to source lines. The list is limited to 80 service pairs and 500 internal links. The map is kept in memory until reload. Only the editable simulation is saved or shared. Optional integrations stay outside the simulated read path. Compare the code model with a manifest estimate or an optional AI draft when available. Static patterns can miss dynamic calls or aliases and can include unused dependencies.
