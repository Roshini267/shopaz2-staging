import { daysAgo } from '@/utils/format'

/**
 * DEMO ACCOUNTS ONLY. These are fictional people and the shared password is
 * public. Replace with a real auth API before going live.
 */
export const DEMO_PASSWORD = 'Demo@123'

const address = {
  id: 'ADR-1', label: 'Home', name: 'Ananya Rao', phone: '9000000001', line: '12-4, Gandhi Road', city: 'Kuppam', state: 'Andhra Pradesh', pincode: '517425', isDefault: true,
}

export const users = [
  { id: 'USR-1', name: 'Ananya Rao', email: 'customer@shopa2z.demo', phone: '9000000001', role: 'customer', status: 'Active', joined: daysAgo(210), addresses: [address, { ...address, id: 'ADR-2', label: 'Work', line: '3rd Floor, Station Road', isDefault: false }], prefs: { upi: 'ananya@demo', method: 'upi', orderAlerts: true, offers: true, priceDrops: false } },
  { id: 'USR-2', name: 'Ramesh Gowda', email: 'farmer@shopa2z.demo', phone: '9000000002', role: 'farmer', status: 'Active', joined: daysAgo(180), village: 'Gudupalle', district: 'Chittoor', state: 'Andhra Pradesh' },
  { id: 'USR-3', name: 'Priya Sharma', email: 'seller@shopa2z.demo', phone: '9000000003', role: 'seller', status: 'Active', joined: daysAgo(160), business: 'Priya Digital Store', city: 'Bengaluru', state: 'Karnataka' },
  { id: 'USR-4', name: 'Imran Khan', email: 'delivery@shopa2z.demo', phone: '9000000004', role: 'delivery', status: 'Active', joined: daysAgo(120), city: 'Kuppam' },
  { id: 'USR-5', name: 'Kavya Nair', email: 'admin@shopa2z.demo', phone: '9000000005', role: 'admin', status: 'Active', joined: daysAgo(300) },
  { id: 'USR-6', name: 'Arjun Mehta', email: 'superadmin@shopa2z.demo', phone: '9000000006', role: 'superadmin', status: 'Active', joined: daysAgo(320) },
  { id: 'USR-7', name: 'Lakshmi Devi', email: 'lakshmi@shopa2z.demo', phone: '9000000007', role: 'farmer', status: 'Active', joined: daysAgo(90), village: 'Santhipuram', district: 'Chittoor', state: 'Andhra Pradesh' },
  { id: 'USR-8', name: 'Suresh Babu', email: 'suresh@shopa2z.demo', phone: '9000000008', role: 'farmer', status: 'Active', joined: daysAgo(75), village: 'Palamaner', district: 'Chittoor', state: 'Andhra Pradesh' },
  { id: 'USR-9', name: 'Meena Textiles', email: 'meena@shopa2z.demo', phone: '9000000009', role: 'seller', status: 'Active', joined: daysAgo(140), business: 'Meena Textiles', city: 'Kuppam', state: 'Andhra Pradesh' },
  { id: 'USR-10', name: 'Joseph Thomas', email: 'joseph@shopa2z.demo', phone: '9000000010', role: 'seller', status: 'Active', joined: daysAgo(130), business: 'HomeNest Living', city: 'Chennai', state: 'Tamil Nadu' },
  { id: 'USR-11', name: 'Rahul Verma', email: 'rahul@shopa2z.demo', phone: '9000000011', role: 'customer', status: 'Active', joined: daysAgo(60) },
  { id: 'USR-12', name: 'Sneha Pillai', email: 'sneha@shopa2z.demo', phone: '9000000012', role: 'customer', status: 'Active', joined: daysAgo(35) },
  { id: 'USR-13', name: 'Vikram Reddy', email: 'vikram@shopa2z.demo', phone: '9000000013', role: 'customer', status: 'Suspended', joined: daysAgo(28) },
]

export const demoAccounts = users.slice(0, 6).map(({ name, email, role }) => ({ name, email, role }))
