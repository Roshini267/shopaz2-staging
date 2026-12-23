import { daysAgo } from '@/utils/format'
import { products } from './products'
import { users } from './users'

export const ORDER_FLOW = ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered']

const people = { 'USR-1': users[0], 'USR-11': users[10], 'USR-12': users[11] }
const home = users[0].addresses[0]
let seq = 4200

function order(customerId, daysBack, status, lines, method = 'UPI') {
  seq += 1
  const items = lines.map(([name, qty]) => {
    const p = products.find((x) => x.name === name)
    return { productId: p.id, name: p.name, image: p.image, price: p.price, mrp: p.mrp, unit: p.unit, kind: p.kind, qty }
  })
  const first = products.find((x) => x.id === items[0].productId)
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
  const delivery = subtotal >= 499 ? 0 : 40
  const stop = status === 'Cancelled' ? 0 : ORDER_FLOW.indexOf(status)
  const history = ORDER_FLOW.slice(0, stop + 1).map((s, i) => ({ status: s, at: daysAgo(Math.max(0, daysBack - i * 0.8)) }))
  if (status === 'Cancelled') history.push({ status, at: daysAgo(daysBack - 0.5) })
  const person = people[customerId]
  return {
    id: `A2Z-${seq}`, customerId, customerName: person.name, sellerId: first.sellerId, sellerName: first.sellerName, date: daysAgo(daysBack),
    items, subtotal, delivery, discount: 0, total: subtotal + delivery, deliveryOption: 'Standard',
    payment: { method, status: status === 'Cancelled' ? 'Refunded' : 'Paid', ref: `DEMO${seq}` },
    address: { ...home, id: undefined, name: person.name, phone: person.phone }, status, history,
    deliveryPartnerId: stop >= 2 ? 'USR-4' : null,
  }
}

export const orders = [
  order('USR-1', 0.2, 'Placed', [['Fresh Tomatoes', 3], ['Onions', 2]]),
  order('USR-12', 0.4, 'Placed', [['Brinjal', 2], ['Groundnuts', 4]], 'Wallet'),
  order('USR-1', 1.2, 'Out for delivery', [['Wireless Headphones', 1]]),
  order('USR-11', 0.6, 'Placed', [['Smart Watch', 1], ['Silent Mouse', 1]], 'Credit card'),
  order('USR-12', 1.5, 'Packed', [['Onions', 5], ['Red Chilli', 1]]),
  order('USR-11', 2.4, 'Shipped', [['Laptop (i5, 16GB)', 1]], 'Net banking'),
  order('USR-1', 3, 'Shipped', [['Silk Blend Saree', 1]], 'Debit card'),
  order('USR-12', 5, 'Delivered', [['Portable Speaker', 2]]),
  order('USR-1', 6, 'Delivered', [['Mangoes', 5], ['Bananas', 2]]),
  order('USR-11', 7, 'Delivered', [['Fresh Tomatoes', 10], ['Green Capsicum', 2]]),
  order('USR-12', 9, 'Cancelled', [['Game Controller', 1]], 'Credit card'),
  order('USR-1', 11, 'Delivered', [['Air Fryer 4.5L', 1]], 'Credit card'),
  order('USR-11', 13, 'Delivered', [['Smartphone 5G', 1]], 'Net banking'),
  order('USR-12', 16, 'Delivered', [['Onions', 20], ['Fresh Tomatoes', 15]]),
  order('USR-1', 19, 'Delivered', [['27 inch Monitor with Keyboard', 1], ['Wireless Keyboard', 1]], 'Credit card'),
  order('USR-11', 22, 'Delivered', [['Groundnuts', 12]]),
  order('USR-1', 26, 'Cancelled', [['Red Chilli', 2]]),
  order('USR-12', 27, 'Delivered', [['Rechargeable Battery Pack', 2]]),
]

const FEE = 0.05
export const settlements = orders
  .filter((o) => o.status === 'Delivered')
  .map((o, i) => {
    const farmer = o.items[0].kind === 'produce'
    const fee = farmer ? 0 : Math.round(o.subtotal * FEE)
    return { id: `SET-${700 + i}`, orderId: o.id, payeeId: o.sellerId, payeeName: o.sellerName, payeeRole: farmer ? 'farmer' : 'seller', gross: o.subtotal, fee, amount: o.subtotal - fee, date: o.date, status: i < 2 ? 'Pending' : 'Paid' }
  })
