import { spawn } from 'child_process'

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const processes = [
  spawn(npmCommand, ['run', 'dev', '--workspace=backend'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, NODE_ENV: 'development', PORT: '3000' },
  }),
  spawn(npmCommand, ['run', 'dev', '--workspace=frontend'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, PORT: '5173' },
  }),
]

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