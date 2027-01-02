import test from 'node:test'
import assert from 'node:assert/strict'
import { lookupBusiness } from '../src/services/businessLookup.js'
import { DEFAULT_ADMIN_INVOICE } from '../../shared/orderInvoice.mjs'

const gstin = '27ABCDE1234F1Z5'

test('a saved API key does not spend credits by default', async t => {
  const request = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected paid lookup'))
  const config = { GSTINCHECK_API_KEY: 'test' }
  assert.equal(await lookupBusiness(gstin, config), null)
  assert.equal(await lookupBusiness(gstin, { ...config, GSTINCHECK_ENABLED: 'false' }), null)
  const local = await lookupBusiness(DEFAULT_ADMIN_INVOICE.companyGstin, config)
  assert.equal(request.mock.callCount(), 0)
  assert.equal(local.companyName, DEFAULT_ADMIN_INVOICE.bankAccountName)
  assert.match(local.pincode, /^\d{6}$/)
  assert.equal(local.bankAccountNo, undefined)
})

test('map only matching GST records and registration fields', async t => {
  const data = { gstin, lgnm: 'Example', pradr: { addr: { bno: '1', st: 'Main Road', locality: 'Fort', pncd: '400001' } } }
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data }))
  const config = { GSTINCHECK_API_KEY: 'test', GSTINCHECK_ENABLED: 'true' }
  const result = await lookupBusiness(gstin, config)
  assert.equal(result.companyName, 'Example')
  assert.equal(result.address, '1, Main Road')
  assert.equal(result.area, 'Fort')
  assert.equal(result.pincode, '400001')
  data.gstin = 'different'
  assert.equal(await lookupBusiness(gstin, config), null)
})
