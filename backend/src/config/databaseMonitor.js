export function createDatabaseMonitor(check) {
  let state = 'starting'
  let nextCheck = 0
  let pending
  let timer
  let failures = 0

  function failed(error) {
    const quota = error.code === 'ER_USER_LIMIT_REACHED' || error.errno === 1226
    state = quota ? 'limited' : 'unavailable'
    const delay = quota ? 120000 : Math.min(60000, 5000 * 2 ** Math.min(failures, 4))
    failures++
    nextCheck = Date.now() + delay
    clearTimeout(timer)
    timer = setTimeout(() => {
      nextCheck = 0
      return refresh()
    }, delay)
    timer.unref()
    console.warn('[database]', error.code || 'connection failed', 'retry in', delay / 1000, 'seconds')
  }

  function refresh() {
    if (pending) return pending
    if (Date.now() < nextCheck) return Promise.resolve()
    clearTimeout(timer)
    pending = Promise.resolve().then(check).then(() => {
      if (state !== 'connected') console.log('[database] Connected')
      state = 'connected'
      failures = 0
      nextCheck = Date.now() + 10000
    }).catch(failed).finally(() => { pending = undefined })
    return pending
  }

  return {
    refresh,
    get state() { return state },
    get ready() { return state === 'connected' },
    get retryAfter() { return Math.max(1, Math.ceil((nextCheck - Date.now()) / 1000)) },
    report(error) {
      if (state === 'connected' && (error.errno === 1226 || error.code === 'ER_USER_LIMIT_REACHED')) failed(error)
    },
  }
}
