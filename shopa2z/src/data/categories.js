const img = (n) => `/assets/images/catalog/${n}.webp`

// `tint` is the tile background used on category tiles.
export const categories = [
  { id: 'fashion', name: 'Fashion', image: img('cat-dress'), tint: '#e3f0ff', blurb: 'Kurtas, sarees, shirts and shoes', popular: ['Saree', 'Shoes', 'Handbag'] },
  { id: 'electronics', name: 'Electronics', image: img('cat-laptop'), tint: '#e3eeff', blurb: 'Laptops, audio and wearables', popular: ['Laptop', 'Headphones', 'Smart Watch'] },
  { id: 'mobiles', name: 'Mobiles', image: img('phone'), tint: '#ece8ff', blurb: '5G phones and accessories', popular: ['Smartphone', 'Charger'] },
  { id: 'home', name: 'Home & Living', image: img('cat-sofa'), tint: '#fff0dc', blurb: 'Kitchen, decor and daily needs', popular: ['Lamp', 'Dinner Set', 'Mirror'] },
  { id: 'fresh', name: 'Fresh & Groceries', image: img('cat-groceries'), tint: '#e8f5e4', blurb: 'Vegetables, fruits and staples', popular: ['Tomatoes', 'Mangoes', 'Rice'] },
  { id: 'beauty', name: 'Beauty', image: img('cat-beauty'), tint: '#ffe6f0', blurb: 'Skin, hair and personal care', popular: ['Lipstick', 'Soap', 'Lotion'] },
  { id: 'toys', name: 'Toys & Baby', image: img('cat-teddy'), tint: '#ffefdf', blurb: 'Play, learn and baby care', popular: ['Teddy', 'Puzzle', 'Kite'] },
  { id: 'sports', name: 'Sports & Fitness', image: img('cat-dumbbell'), tint: '#eee8ff', blurb: 'Cricket, gym and cycling', popular: ['Cricket Bat', 'Football', 'Bicycle'] },
  { id: 'auto', name: 'Auto Accessories', image: img('cat-car'), tint: '#ffe6e6', blurb: 'Care and tools for your vehicle', popular: ['Tool Box', 'Torch'] },
  { id: 'furniture', name: 'Furniture', image: img('chair'), tint: '#f7ebe2', blurb: 'Beds, chairs and sofas', popular: ['Bed', 'Chair', 'Sofa'] },
  { id: 'books', name: 'Books', image: img('books'), tint: '#e4f4ec', blurb: 'Study, stories and stationery', popular: ['Notebook', 'Books'] },
  { id: 'appliances', name: 'Appliances', image: img('tv'), tint: '#e7eef3', blurb: 'Kitchen and home appliances', popular: ['Air Fryer', 'TV'] },
  { id: 'two-wheelers', name: 'Two Wheelers', image: img('scooter'), tint: '#ffe9e4', blurb: 'Helmets, parts and gear', popular: ['Helmet', 'Gloves'] },
  { id: 'spiritual', name: 'Pooja Essentials', image: img('diya'), tint: '#fff0d6', blurb: 'Diyas, bells and malas', popular: ['Diya', 'Bell', 'Mala'] },
  { id: 'travel', name: 'Travel', image: img('cat-plane'), tint: '#e1f1ff', blurb: 'Buses, trains, flights and stays', to: '/travel' },
  { id: 'temple', name: 'Temple & Spiritual', image: img('cat-temple'), tint: '#fff1d2', blurb: 'Darshan information and yatras', to: '/temples' },
  { id: 'services', name: 'Local Services', image: img('wrench'), tint: '#e8eef2', blurb: 'Electricians, plumbers, tailors', to: '/local-services' },
]

export const shopCategories = categories.filter((c) => !c.to)
export const categoryName = (id) => categories.find((c) => c.id === id)?.name ?? id
