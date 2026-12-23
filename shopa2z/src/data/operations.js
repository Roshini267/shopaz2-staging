import { daysAgo, daysAhead } from '@/utils/format'
import { orders } from './orders'
import { products } from './products'

const byName = (n) => products.find((p) => p.name === n)
const orderWith = (n) => orders.find((o) => o.status === 'Delivered' && o.items.some((i) => i.name === n))

export const applications = [
  { id: 'APP-301', type: 'farmer', name: 'Venkatesh Naidu', phone: '9000000021', email: 'venkatesh@shopa2z.demo', district: 'Chittoor', state: 'Andhra Pradesh', details: { Village: 'Ramakuppam', 'Farm size': '3.5 acres', Produce: 'Vegetables, Flowers' }, document: 'land-record.pdf', date: daysAgo(1), status: 'Pending', remarks: '' },
  { id: 'APP-302', type: 'seller', name: 'Farida Begum', business: 'Farida Home Bakes', phone: '9000000022', email: 'farida@shopa2z.demo', district: 'Kuppam', state: 'Andhra Pradesh', details: { Business: 'Farida Home Bakes', Category: 'Fresh & Groceries', GSTIN: 'Not provided' }, document: 'shop-licence.jpg', date: daysAgo(2), status: 'Pending', remarks: '' },
  { id: 'APP-298', type: 'farmer', name: 'Lakshmi Devi', phone: '9000000007', email: 'lakshmi@shopa2z.demo', district: 'Chittoor', state: 'Andhra Pradesh', details: { Village: 'Santhipuram', 'Farm size': '2 acres', Produce: 'Vegetables' }, document: 'id-proof.pdf', date: daysAgo(90), status: 'Approved', remarks: 'Documents verified.' },
  { id: 'APP-296', type: 'seller', name: 'Karan Malhotra', business: 'KM Gadgets', phone: '9000000024', email: 'karan@shopa2z.demo', district: 'Bengaluru', state: 'Karnataka', details: { Business: 'KM Gadgets', Category: 'Electronics', GSTIN: 'Mismatch' }, document: 'gst.pdf', date: daysAgo(40), status: 'Rejected', remarks: 'Business name does not match the document.' },
]

export const complaints = [
  { id: 'CMP-81', type: 'Product damage', orderId: orderWith('Air Fryer 4.5L').id, customerId: 'USR-1', customerName: 'Ananya Rao', against: 'HomeNest Living', subject: 'Basket handle arrived cracked', details: 'The box was dented on one side and the handle has a crack near the hinge.', images: [byName('Air Fryer 4.5L').image], date: daysAgo(2), status: 'Open', remarks: [] },
  { id: 'CMP-80', type: 'Late delivery', orderId: orders[5].id, customerId: 'USR-11', customerName: 'Rahul Verma', against: 'Priya Digital Store', subject: 'Laptop delayed by two days', details: 'Expected on Monday, still showing shipped.', images: [], date: daysAgo(3), status: 'In review', remarks: [{ by: 'Kavya Nair', text: 'Asked the delivery hub for an update.', at: daysAgo(2) }] },
  { id: 'CMP-77', type: 'Seller dispute', orderId: orders[10].id, customerId: 'USR-12', customerName: 'Sneha Pillai', against: 'Priya Digital Store', subject: 'Refund amount query', details: 'Wanted confirmation that the refund covered delivery charges.', images: [], date: daysAgo(8), status: 'Resolved', remarks: [{ by: 'Kavya Nair', text: 'Full amount refunded. Customer confirmed.', at: daysAgo(6) }] },
]

export const returns = [
  { id: 'RET-51', orderId: orderWith('27 inch Monitor with Keyboard').id, customerId: 'USR-1', customerName: 'Ananya Rao', sellerId: 'USR-3', productId: byName('Wireless Keyboard').id, productName: 'Wireless Keyboard', image: byName('Wireless Keyboard').image, amount: 1299, reason: 'Item is defective', details: 'Two keys do not respond.', images: [], date: daysAgo(15), status: 'Refunded', history: [{ status: 'Requested', at: daysAgo(15) }, { status: 'Approved', at: daysAgo(14) }, { status: 'Picked up', at: daysAgo(12) }, { status: 'Refunded', at: daysAgo(10) }] },
]

export const rewards = [
  { id: 'RWD-1', userId: 'USR-1', label: 'Welcome bonus', points: 100, date: daysAgo(200) },
  { id: 'RWD-2', userId: 'USR-1', label: 'Order delivered: 27 inch Monitor with Keyboard', points: 132, date: daysAgo(16) },
  { id: 'RWD-3', userId: 'USR-1', label: 'Friend joined with your code', points: 150, date: daysAgo(12) },
  { id: 'RWD-4', userId: 'USR-1', label: 'Order delivered: Air Fryer 4.5L', points: 32, date: daysAgo(8) },
]

// type: percent | flat. `minimum` is the cart subtotal needed.
export const coupons = [
  { id: 'WELCOME10', type: 'percent', value: 10, cap: 200, minimum: 299, label: '10% off up to ₹200' },
  { id: 'FRESH50', type: 'flat', value: 50, minimum: 300, produceOnly: true, label: '₹50 off farm produce above ₹300' },
  { id: 'A2Z500', type: 'flat', value: 500, minimum: 5000, label: '₹500 off orders above ₹5,000' },
]

const campaign = (id, name, groupPrice, target, joinedQty, participants, days, note, status = 'Active') => {
  const p = byName(name)
  return { id, productId: p.id, title: p.name, image: p.image, unit: p.unit, price: p.price, groupPrice, target, joinedQty, participants, endsAt: daysAhead(days), note, status, members: [] }
}
export const campaigns = [
  campaign('GRP-11', 'Onions', 25, 500, 385, 42, 2, 'Direct from Gudupalle. Pickup at the Kuppam hub or home delivery.'),
  campaign('GRP-12', 'Mangoes', 95, 200, 120, 23, 4, 'Banganapalli mangoes from Palamaner, packed in 5 kg boxes.'),
  campaign('GRP-13', 'LED Bulb 12W (Pack of 4)', 310, 100, 64, 38, 6, 'Bulk order for apartments and hostels.'),
  campaign('GRP-14', 'Ruled Notebooks (Set of 6)', 230, 150, 58, 31, 9, 'Back-to-school group order for parents.'),
  campaign('GRP-09', 'Potatoes', 19, 400, 400, 51, -1, 'Target reached. Orders are being packed.', 'Successful'),
]

export const notifications = [
  { id: 'NTF-1', userId: 'USR-1', title: 'Your headphones are out for delivery', body: 'Expected today by 8 PM.', to: '/orders', date: daysAgo(0.1), read: false },
  { id: 'NTF-2', userId: 'USR-1', title: 'You earned 32 points', body: 'From your Air Fryer order.', to: '/rewards', date: daysAgo(8), read: true },
  { id: 'NTF-3', userId: 'USR-2', title: 'New order for tomatoes and onions', body: 'Accept it to start packing.', to: '/farmer/orders', date: daysAgo(0.2), read: false },
  { id: 'NTF-4', userId: 'USR-3', title: 'Silent Mouse is running low', body: 'Only 4 left in stock.', to: '/seller/inventory', date: daysAgo(0.5), read: false },
]
