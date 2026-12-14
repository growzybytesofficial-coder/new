import { spawn } from 'child_process'
import net from 'net'

const spawnNpm = (args, options) => {
  if (process.platform === 'win32') {
    if (!process.env.npm_execpath) {
      throw new Error('Run the development launcher with `npm run dev` on Windows.')
    }
    return spawn(process.execPath, [process.env.npm_execpath, ...args], options)
  }
  return spawn('npm', args, options)
}

const DEFAULT_BACKEND_PORT = 3005
const FRONTEND_PORT = 5173
const ADMIN_PORT = 4173

const waitForBackend = async (port, backend, timeoutMs = 120000) => {
  const startedAt = Date.now()

  while (Date.now() - startedAt < timeoutMs) {
    if (backend.exitCode !== null || backend.signalCode !== null) return false

    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/health`)
      if (response.ok) return true
    } catch {
      // backend is still starting up; keep waiting
    }

    await new Promise((resolve) => setTimeout(resolve, 500))
  }

  return false
}

const findAvailablePort = (preferredPort, maxAttempts = 20) =>
  new Promise((resolve) => {
    const tryPort = (port, attemptsLeft) => {
      const tester = net.createServer()

      tester.once('error', () => {
        if (attemptsLeft <= 0) {
          resolve(preferredPort)
          return
        }
        tryPort(port + 1, attemptsLeft - 1)
      })

      tester.once('listening', () => {
        tester.close(() => resolve(port))
      })

      tester.listen(port, '127.0.0.1')
    }

    tryPort(preferredPort, maxAttempts)
  })

const startDevServers = async () => {
  const backendPort = await findAvailablePort(DEFAULT_BACKEND_PORT)
  const backendTarget = `http://localhost:${backendPort}`

  const backend = spawnNpm(['run', 'dev', '--workspace=backend', '--', '--port', String(backendPort)], {
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'development', PORT: String(backendPort) },
  })

  const backendReady = await waitForBackend(backendPort, backend)
  if (!backendReady) {
    console.error(`[dev] Backend did not become healthy on ${backendTarget} within 120 seconds`)
    if (backend.exitCode === null && backend.signalCode === null) backend.kill('SIGTERM')
    process.exit(1)
  }

  const frontend = spawnNpm(['run', 'dev', '--workspace=frontend', '--', '--host', '0.0.0.0', '--port', String(FRONTEND_PORT)], {
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'development', PORT: String(FRONTEND_PORT), VITE_API_URL: backendTarget },
  })

  const admin = spawnNpm(['run', 'dev', '--workspace=admin', '--', '--host', '0.0.0.0', '--port', String(ADMIN_PORT)], {
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'development', PORT: String(ADMIN_PORT), VITE_API_URL: backendTarget },
  })

  const processes = [backend, frontend, admin]
  let shuttingDown = false

  const shutdown = () => {
    if (shuttingDown) return
    shuttingDown = true
    for (const child of processes) {
      child.kill('SIGTERM')
    }
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)

  for (const child of processes) {
    child.on('exit', (code, signal) => {
      if (!shuttingDown && code !== 0) {
        console.error(`Development process stopped (${code ?? signal})`)
        shutdown()
        process.exitCode = code || 1
      }
    })
  }
}

startDevServers().catch((error) => {
  console.error('Failed to start development server:', error)
  process.exit(1)
})
