// Run from the extracted Hostinger app root. Pass a deployed origin to test it instead.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const route = '/downloads/IT-Saathi.apk'
const expected = await readFile('dist' + route)
assert.equal(expected.readUInt32LE(), 0x04034b50, 'Expected an APK archive')
let origin = process.argv[2]
let server
try {
  if (!origin) {
    process.env.NODE_ENV = 'production'
    const { default: app, setupFrontendRouting } = await import(pathToFileURL(resolve('backend/src/app.js')))
    await setupFrontendRouting(app)
    server = app.listen(0, '127.0.0.1')
    await once(server, 'listening')
    origin = 'http://127.0.0.1:' + server.address().port
  }
  const url = new URL(route, origin)
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'application/vnd.android.package-archive')
  assert.match(response.headers.get('content-disposition') || '', /^attachment;.*IT-Saathi\.apk/i)
  assert.ok(expected.equals(Buffer.from(await response.arrayBuffer())), 'Download differs from release APK')
  console.log('APK verified', url.href, expected.length, 'bytes')
} finally {
  server?.close()
}
