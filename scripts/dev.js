import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const workspace = name => fileURLToPath(new URL('../' + name + '/', import.meta.url))
const children = new Set()
let closing = false

function shutdown(code) {
  if (closing) return
  closing = true
  process.exitCode = code
  for (const child of children) child.kill('SIGTERM')
}

function launch(name, script, args, env) {
  const child = fork(script, args, {
    cwd: workspace(name),
    env: { ...process.env, NODE_ENV: 'development', ...env },
  })
  children.add(child)
  child.on('error', error => {
    console.error('[dev]', name, error.message)
    shutdown(1)
  })
  child.once('exit', (code, signal) => {
    children.delete(child)
    if (!closing) {
      console.error('[dev]', name, 'stopped', signal ?? code)
      shutdown(code ?? 1)
    }
  })
  return child
}

process.once('SIGINT', () => shutdown(0))
process.once('SIGTERM', () => shutdown(0))

// Wait for this child's actual listener, never a health response from another process.
const backend = launch('backend', 'src/server.js', ['--port', '3005'], {
  PORT: '3005', ITSAATHI_DEV_LAUNCHER: '1',
})
backend.on('message', message => {
  if (closing || message?.type !== 'listening') return
  const target = 'http://localhost:' + message.port
  console.log('[dev] API ready at', target)
  for (const [name, port] of [['frontend', '5173'], ['admin', '4173']]) {
    const vite = fileURLToPath(new URL('./bin/vite.js', import.meta.resolve('vite/package.json')))
    launch(name, vite, ['--host', '0.0.0.0', '--port', port], {
      PORT: port, VITE_API_URL: target,
    })
  }
})
