import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const ca = join(homedir(), 'Library/Application Support/mkcert/rootCA.pem')
const env = { ...process.env }
if (!env.NODE_EXTRA_CA_CERTS && existsSync(ca)) {
  env.NODE_EXTRA_CA_CERTS = ca
}

const child = spawn(process.execPath, [
  join('node_modules/nuxt/bin/nuxt.mjs'),
  'dev',
  ...process.argv.slice(2),
], {
  stdio: 'inherit',
  env,
})

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal)
    return
  }
  process.exit(code ?? 1)
})
