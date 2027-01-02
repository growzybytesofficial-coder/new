import test from 'node:test'
import assert from 'node:assert/strict'
import { shipmentEvent, shipmentStage } from '../src/services/shipmentEvent.js'

test('matches seller order and preserves leading zeros in AWB', () => {
  const event = shipmentEvent({ data: [{ channel_order_id: 'JIT-17908', order_id: 123,
    awb_number: '001234', courier_name: 'Example', current_status: 'IN_TRANSIT', edd: '2027-01-02' }] })
  assert.equal(event.order, 'JIT-17908')
  assert.equal(event.awb, '001234')
  assert.equal(event.courier, 'Example')
  assert.equal(event.eta, '2027-01-02')
  assert.equal(shipmentStage(event.status), 'Shipped')
})

test('shipment cancellation, pending pickup and failed delivery do not close a sale', () => {
  for (const status of ['Cancelled', 'Not picked up', 'Pickup scheduled', 'Undelivered', 'RTO in transit'])
    assert.equal(shipmentStage(status), null)
  assert.equal(shipmentStage('Delivered'), 'Delivered')
  assert.equal(shipmentStage('RTO Delivered'), 'Returned')
  assert.equal(shipmentStage('Shipped'), 'Shipped')
})

test('accepts flat notifications and ignores non-scalar IDs', () => {
  const event = shipmentEvent({ order_id: {}, tracking_id: 'XYZ', carrier_name: 'Example' })
  assert.equal(event.order, null)
  assert.equal(event.awb, 'XYZ')
  assert.equal(event.courier, 'Example')
})

test('Shipmozo forward webhook maps carrier, timestamp and scan history', () => {
  const event = shipmentEvent({ carrier: 'Delhivery', current_status: 'Delivered',
    shipment_type: 'Forward', delivery_name: 'John', delivery_phone: '00123',
    status_time: '2025-07-15 09:12:16', status_feed: { scan: [
      { date: '2025-07-11 05:10:59', status: 'Shipment picked up' },
      { date: '2025-07-14 09:12:16', status: 'Delivered to consignee', location: 'Mumbai' },
    ] } })
  assert.equal(event.courier, 'Delhivery')
  assert.equal(event.updated, '2025-07-15 09:12:16')
  assert.equal(event.location, 'Mumbai')
  assert.equal(event.pickup, '2025-07-11 05:10:59')
  assert.equal(event.scans[0].status, 'Delivered to consignee')
  assert.equal(event.deliveryPhone, '00123')
})

test('custom booking track-order response uses scan_detail and leaves pickup pending', () => {
  const event = shipmentEvent({data: { order_id: 'SM1', reference_id: '', awb_number: '0012',
    courier: 'Delhivery', order_status: 'SCHEDULED', current_status: 'Pickup Pending',
    scan_detail: [{status:'Manifest uploaded', location:'Agra',date:'2026-12-31 06:05:01'}] }})
  assert.equal(event.location, 'Agra')
  assert.equal(event.reference, null)
  assert.equal(event.bookingStatus, 'SCHEDULED')
  assert.equal(shipmentStage(event.status), null)
})

import { customOrderMatch } from '../src/services/shipmentEvent.js'
const buyer = { customerName: 'Test Buyer', customerPhone: '9876543210', shippingPincode: '123456',
  totalAmount: 1000, createdAt: '2026-01-01', status: 'Processing' }
const notice = { deliveryPhone: '+91 98765 43210', deliveryName: ' TEST   BUYER ', updated: '2026-01-02 10:00:00' }
test('only a unique matching custom booking can be linked', () => {
  assert.equal(customOrderMatch([buyer], notice), buyer)
  assert.equal(customOrderMatch([buyer, buyer], notice), null)
  assert.equal(customOrderMatch([buyer], { ...notice, deliveryName: 'Another buyer' }), null)
  assert.equal(customOrderMatch([buyer], { ...notice, amount: '500' }), null)
  assert.equal(customOrderMatch([buyer], { ...notice, pin: '123450' }), null)
  assert.equal(customOrderMatch([buyer], { ...notice, updated: '2025-12-31' }), null)
  assert.equal(customOrderMatch([{ ...buyer, trackingNumber: 'OLD' }], notice), null)
  assert.equal(customOrderMatch([{ ...buyer, status: 'Cancelled' }], notice), null)
})
