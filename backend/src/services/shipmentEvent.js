export function shipmentEvent(body) {
  const data = Array.isArray(body?.data) ? body.data[0] : body?.data
  const row = { ...body, ...data }
  const get = (...keys) => {
    for (const key of keys) {
      const value = row[key]
      if (['string', 'number'].includes(typeof value) && String(value).trim()) return String(value).trim().slice(0, 128)
    }
    return null
  }
  const feed = row.status_feed?.scan ?? row.scan_detail
  const clean = value => typeof value === 'string' ? value.trim().slice(0, 256) : ''
  const scans = Array.isArray(feed) ? feed.slice(0, 200).map(scan => ({
    date: clean(scan?.date), status: clean(scan?.status), location: clean(scan?.location),
  })).filter(scan => scan.status).sort((a, b) => b.date.localeCompare(a.date)) : []
  return {
    scans: scans.length ? scans : null,
    type: get('shipment_type'),
    deliveryName: get('delivery_name'),
    deliveryPhone: get('delivery_phone'),
    pin: get('delivery_pincode', 'delivery_pin_code', 'consignee_pin_code'),
    amount: get('order_amount', 'invoice_value'),
    order: get('channel_order_id', 'merchant_order_id', 'order_id', 'orderId'),
    reference: get('reference_id', 'refrence_id', 'referenceId'),
    bookingStatus: get('order_status'),
    awb: get('awb_number', 'awb', 'awb_code', 'tracking_number', 'tracking_id'),
    courier: get('carrier', 'courier', 'courier_name', 'carrier_name', 'courier_company', 'courier_company_service'),
    status: get('current_status', 'shipment_status', 'order_status', 'status'),
    eta: get('expected_delivery_date', 'estimated_delivery', 'edd'),
    location: get('current_location', 'location') || scans[0]?.location,
    remark: get('remarks', 'remark', 'activity') || scans[0]?.status,
    pickup: get('pickup_date', 'pickup_time') || scans.find(scan => /^(shipment )?picked up$/i.test(scan.status))?.date,
    updated: get('status_time', 'status_updated_at', 'event_time', 'updated_at'),
  }
}

export function shipmentStage(status) {
  const value = String(status || '').trim().toLowerCase().replace(/[_-]+/g, ' ')
  if (/^(delivered|shipment delivered)$/.test(value)) return 'Delivered'
  if (/^(returned|rto delivered|returned to origin)$/.test(value)) return 'Returned'
  if (/^(shipped|picked up|pickup completed|in transit|dispatched|out for delivery|shipment picked up)$/.test(value)) return 'Shipped'
  return null
}

export function customOrderMatch(rows, event) {
  if (rows.length !== 1) return null
  const order = rows[0]
  if (order.trackingNumber || order.shipmozoReferenceId || order.shipmozoOrderId ||
      !['Processing', 'Pending', 'Confirmed'].includes(order.status)) return null
  const phone = value => String(value || '').replace(/\D/g, '').slice(-10)
  const name = value => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')
  if (phone(event.deliveryPhone).length !== 10 || phone(event.deliveryPhone) !== phone(order.customerPhone)) return null
  if (event.pin && event.pin !== order.shippingPincode) return null
  if (event.amount && Number(event.amount) !== Number(order.totalAmount)) return null
  const exactName = name(event.deliveryName).length >= 4 && name(event.deliveryName) === name(order.customerName)
  if (!exactName && !(event.pin && event.amount)) return null
  const time = Date.parse(event.updated)
  if (!Number.isFinite(time) || time < new Date(order.createdAt).getTime()) return null
  return order
}
