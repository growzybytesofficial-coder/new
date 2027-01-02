import test from 'node:test'
import assert from 'node:assert/strict'
import { createDatabaseMonitor } from '../src/config/databaseMonitor.js'

test('hourly quota prevents repeated checks and recovers without restarting', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] })
  let calls = 0
  const monitor = createDatabaseMonitor(async () => {
    if (++calls === 1) throw Object.assign(new Error('quota'), { errno: 1226 })
  })
  await Promise.all(Array.from({length: 20}, () => monitor.refresh()))
  assert.equal(monitor.state, 'limited')
  assert.equal(monitor.retryAfter, 120)
  t.mock.timers.tick(119999)
  await monitor.refresh()
  assert.equal(calls, 1)
  t.mock.timers.tick(1)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(calls, 2)
  assert.equal(monitor.ready, true)
  monitor.report({ code: 'ER_USER_LIMIT_REACHED' })
  assert.equal(monitor.ready, false)
  t.mock.timers.tick(120000)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(monitor.ready, true)
})

test('a transient disconnect retries after five seconds without repeated polling', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] })
  let calls = 0
  const monitor = createDatabaseMonitor(async () => {
    if (++calls === 1) throw Object.assign(new Error('reset'), { code: 'ECONNRESET' })
  })
  await monitor.refresh()
  assert.equal(monitor.state, 'unavailable')
  t.mock.timers.tick(5000)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(monitor.ready, true)
  await monitor.refresh()
  assert.equal(calls, 2)
})
