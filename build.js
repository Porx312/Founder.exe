import { spawnSync } from 'node:child_process'
import { build } from 'vite'
import { rmSync } from 'node:fs'

async function publish() {
  if (process.env.VERCEL_ENV === 'production' && process.env.CONVEX_DEPLOY_KEY) {
    // Convex injects the public client URL into this child process.
    const result = spawnSync(process.execPath, [
      'node_modules/convex/bin/main.js', 'deploy',
      '--cmd-url-env-var-name', 'VITE_CONVEX_URL',
      '--cmd', 'npm run build:web'
    ], {stdio: 'inherit'})
    if (result.status === 0) return
    console.warn('Convex deployment failed. Publishing the standalone game without cloud actions.')
    rmSync('dist', { recursive: true, force: true })
    process.env.FOUNDER_OFFLINE = '1'
  }
  await build()
}
await publish()
