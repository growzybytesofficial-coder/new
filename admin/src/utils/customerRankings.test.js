import test from 'node:test'
import assert from 'node:assert/strict'
import {rankCustomers, threeMonthsAgo} from './customerRankings.js'

const now = new Date('2026-12-26T12:00:00+05:30')
const buyer = {name:'Customer',email:'buyer@example.com',createdAt:'2026-01-01T00:00:00Z'}
const order = (totalAmount, createdAt = now.toISOString(), status = 'Delivered') =>
  ({customerEmail:' BUYER@example.com ',createdAt,status,totalAmount})
const rank = orders => rankCustomers([buyer],orders,now)[0]

test('Rank boundaries include exact amounts and handle paise', () => {
  for (const [n,level] of [[69999.99,'Unranked'],[70000,'Bronze'],[124999.99,'Bronze'],[125000,'Gold'],[149999.99,'Gold'],[150000,'Silver'],[299999.99,'Silver'],[300000,'Platinum']]) {
    assert.equal(rank([order(n)]).level.name,level)
  }
  assert.equal(rank([order(69999.99),order(0.01)]).level.name,'Bronze')
})

test('History retains imported orders and active orders contribute provisionally', () => {
  const orders = [order(45000,'2026-09-26T12:00:00+05:30'), order(50000,'2026-09-26T11:59:59+05:30'),
    order(100000,'2025-06-01'),order(90000,undefined,'Pending'),order(10000,undefined,'Cancelled'),
    {...order(100000),customerEmail:'someone@example.com'}]
  const result = rank(orders)
  assert.equal(result.history.length,5)
  assert.equal(result.lifetime,195000)
  assert.equal(result.recent,135000)
  assert.equal(result.level.name,'Gold')
  assert.equal(result.provisional,true)
  assert.equal(rankCustomers([buyer],orders,new Date(now.getTime()+1000)).find(row => row.customer === buyer).level.name,'Bronze')
  assert.equal(rank([]).recent,0)
})

test('Calendar month boundaries use IST and clamp February', () => {
  assert.equal(threeMonthsAgo(new Date('2024-05-31T00:30:00+05:30')).toISOString(),'2024-02-28T19:00:00.000Z')
  assert.equal(threeMonthsAgo(new Date('2026-05-31T12:00:00+05:30')).toISOString(),'2026-02-28T06:30:00.000Z')
})

test('Unique mobile fallback, email priority and unlinked buyers reconcile to all orders', () => {
  const a = {...buyer,phone:'+91 98765 43210'}
  const b = {...buyer,email:'second@example.com',phone:'8765432109'}
  const mobile = {...order(45000,undefined,'Processing'), customerEmail:'old@example.com',customerPhone:'09876543210'}
  const rows = rankCustomers([a,b],[mobile,{...mobile,customerEmail:b.email},order(1000)],now)
  assert.equal(rows.length,2)
  assert.equal(rows[0].recent,46000)
  assert.equal(rows[1].recent,45000)
  const shared = rankCustomers([a,{...b,phone:a.phone}],[mobile,{...mobile,status:'Cancelled'}],now)
  assert.equal(shared[0].customer.guest,true)
  assert.equal(shared[0].history.length,2)
  assert.equal(shared[0].recent,45000)
  assert.equal(shared[1].history.length,0)
})

test('Status changes update provisional rank without retaining cancelled value', () => {
  for (const status of ['Pending','Processing','Shipped','Delivered','Cancelled','Refunded']) {
    const row = rank([order(75000,undefined,status)])
    assert.equal(row.recent,['Cancelled','Refunded'].includes(status) ? 0 : 75000)
    assert.equal(row.provisional,['Pending','Processing','Shipped'].includes(status))
  }
})
