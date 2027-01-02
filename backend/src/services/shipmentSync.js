import { database, query } from '../config/db.js'
import { receiveShipment } from '../models/Order.js'
import Wallet from '../models/Wallet.js'
import { getShipmozoRecord, shipmozoRequest } from './shipmozoService.js'
import { shipmentEvent, shipmentStage, customOrderMatch } from './shipmentEvent.js'

async function saveEvent(event, options) {
  const saved = await receiveShipment(event, shipmentStage(event.status), options)
  if (saved?.status === 'Delivered') {
    await Wallet.creditDeliveredOrder({ orderId: saved.orderId, customerEmail: saved.customerEmail, amount: saved.cashbackReward })
  }
  return saved
}

async function lookup(credentials, awb) {
  const result = await shipmozoRequest(credentials, 'track-order', { queryParams: { awb_number: awb } })
  const event = shipmentEvent(result)
  if (event.awb !== awb || !event.status) throw new Error('Unexpected Shipmozo tracking result')
  return event
}

export async function syncNotification(credentials, event) {
  if (event.awb && !event.reference && event.order && event.deliveryPhone && !/cancel|return|rto/i.test(event.status)) {
    const [known] = await query(
      'SELECT id FROM orders WHERE trackingNumber = ? OR shipmozoOrderId = ? OR orderId = ? LIMIT 1',
      [event.awb, event.order, event.order])
    if (!known.length) {
      const [rows] = await query(
        `SELECT id, customerPhone, customerName, shippingPincode, totalAmount, status,
          trackingNumber, shipmozoReferenceId, shipmozoOrderId, createdAt FROM orders
         WHERE createdAt >= DATE_SUB(NOW(), INTERVAL 30 DAY)
           AND RIGHT(REGEXP_REPLACE(customerPhone, '[^0-9]', ''), 10) = ? LIMIT 2`,
        [event.deliveryPhone.replace(/\D/g, '').slice(-10)])
      const target = customOrderMatch(rows, event)
      if (!target) return null
      const live = await lookup(credentials, event.awb)
      if (live.order !== event.order || live.reference || /cancel|return|rto/i.test(live.status)) return null
      return saveEvent({ ...event, ...Object.fromEntries(Object.entries(live).filter(([,v]) => v)) }, { linkId: target.id })
    }
  }
  return saveEvent(event)
}

// Claim each AWB before calling the carrier so multiple server processes share the queue.
export async function syncShipments() {
  const record = await getShipmozoRecord()
  if (!record) return 0
  const [rows] = await query(
    `SELECT id, trackingNumber FROM orders
     WHERE trackingNumber IS NOT NULL AND trackingNumber <> ''
       AND status NOT IN ('Delivered','Cancelled','Returned')
       AND (shipmozoOrderId IS NOT NULL OR shipmozoReferenceId IS NOT NULL OR shipmozoStatus IS NOT NULL)
       AND COALESCE(shipmozoStatus,'') NOT IN ('Cancelled','Canceled','Rebooking draft')
       AND COALESCE(JSON_EXTRACT(shipmozoEvent,'$.nextCheck'),0) <= UNIX_TIMESTAMP()
     ORDER BY COALESCE(JSON_EXTRACT(shipmozoEvent,'$.nextCheck'),0), id LIMIT 20`)
  let updated = 0
  for (const row of rows) {
    const [claim] = await query(
      `UPDATE orders SET shipmozoEvent = JSON_SET(COALESCE(shipmozoEvent, JSON_OBJECT()), '$.nextCheck', UNIX_TIMESTAMP()+300)
       WHERE id = ? AND trackingNumber = ? AND status NOT IN ('Delivered','Cancelled','Returned')
       AND COALESCE(JSON_EXTRACT(shipmozoEvent,'$.nextCheck'),0) <= UNIX_TIMESTAMP()`, [row.id, row.trackingNumber])
    if (!claim.affectedRows) continue
    try {
      const event = await lookup(record.credentials, row.trackingNumber)
      if (await saveEvent(event, { trackingId: row.id })) updated++
    } catch (err) {
      console.warn('Shipmozo tracking refresh failed for order', row.id, err.code || err.statusCode || 'retry scheduled')
    }
  }
  return updated
}

export function startShipmentSync() {
  let busy = false
  const run = async () => {
    if (busy || !database.ready) return
    busy = true
    try { await syncShipments() }
    catch (err) { console.warn('Shipmozo sync unavailable', err.code || err.statusCode || 'retry scheduled') }
    finally { busy = false }
  }
  const timer = setInterval(run, 60000)
  timer.unref()
  void run()
  return () => clearInterval(timer)
}
