export const levels = [
  { name: 'Bronze', minimum: 70000, style: 'border-orange-200 bg-orange-50 text-orange-900' },
  { name: 'Gold', minimum: 125000, style: 'border-amber-300 bg-amber-50 text-amber-900' },
  { name: 'Silver', minimum: 150000, style: 'border-slate-300 bg-slate-100 text-slate-700' },
  { name: 'Platinum', minimum: 300000, style: 'border-indigo-200 bg-indigo-50 text-indigo-800' },
]

const unranked = { name: 'Unranked', style: 'border-slate-200 bg-white text-slate-500' }
const emailKey = value => String(value || '').trim().toLowerCase()

// Subtract calendar months in IST, clamping e.g. 31 May to 28/29 February.
export function threeMonthsAgo(now) {
  const offset = 330 * 60000
  const date = new Date(now.getTime() + offset)
  const day = date.getUTCDate()
  date.setUTCMonth(date.getUTCMonth() - 2, 0)
  date.setUTCDate(Math.min(day, date.getUTCDate()))
  return new Date(date.getTime() - offset)
}


function phoneKey(value) {
  const digits = String(value || '').replace(/\D/g, '')
  return /^(?:91|0)?[6-9]\d{9}$/.test(digits) ? digits.slice(-10) : ''
}

function uniqueIndex(customers, key) {
  const index = new Map()
  for (const customer of customers) {
    const id = key(customer)
    if (id) index.set(id, index.has(id) ? null : customer)
  }
  return index
}

export function rankCustomers(customers, orders, now) {
  const start = threeMonthsAgo(now).getTime()
  const emails = uniqueIndex(customers, c => emailKey(c.email))
  const phones = uniqueIndex(customers, c => phoneKey(c.phone))
  const groups = new Map(customers.map(c => [c, []]))
  const guests = new Map()
  for (const order of orders) {
    const email = emailKey(order.customerEmail)
    const phone = phoneKey(order.customerPhone)
    let customer = emails.has(email) ? emails.get(email) : phones.get(phone)
    let match = emails.has(email) ? 'Email' : 'Mobile'
    if (!customer) {
      const key = JSON.stringify([email, phone, !email && !phone ? order._id : null])
      if (!guests.has(key)) {
        const guest = { _id: 'guest-' + key, name: order.customerName || 'Guest', email, phone, guest: true }
        guests.set(key, guest)
        groups.set(guest, [])
      }
      customer = guests.get(key)
      match = 'Unlinked'
    }
    const time = new Date(order.createdAt).getTime()
    const status = String(order.status).trim().toLowerCase()
    const amount = Math.round(Number(order.totalAmount) * 100)
    const valid = order.createdAt != null && Number.isFinite(time) && time <= now.getTime() && Number.isSafeInteger(amount) && amount >= 0
    const active = ['pending','processing','shipped','delivered'].includes(status)
    const counted = valid && active && time >= start
    groups.get(customer).push({ order, time, match, counted, amount: valid ? amount : 0,
      delivered: status === 'delivered', reason: !valid ? 'Check date or amount' : !active ? 'Inactive order' : 'Outside three months' })
  }
  return Array.from(groups, ([customer, history]) => {
    let lifetime = 0
    let recent = 0
    let provisional = false
    for (const item of history) {
      if (item.delivered) lifetime += item.amount
      if (item.counted) {
        recent += item.amount
        if (!item.delivered) provisional = true
      }
    }
    history.sort((a,b) => b.time - a.time)
    const next = levels.find(level => recent < level.minimum * 100)
    const index = next ? levels.indexOf(next) : levels.length
    return { customer, history, lifetime: lifetime / 100, recent: recent / 100, provisional,
      level: levels[index - 1] || unranked, next }
  }).sort((a,b) => b.recent - a.recent || b.lifetime - a.lifetime || b.history.length - a.history.length ||
    String(a.customer.name).localeCompare(String(b.customer.name)))
}
