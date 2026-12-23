const cat = (n) => `/assets/images/catalog/${n}.webp`

export const stores = [
  { id: 'STR-1', name: 'Sri Balaji Kirana', type: 'Groceries', distance: 0.6, rating: 4.6, open: '7 AM to 9 PM', area: 'Gandhi Road, Kuppam', image: cat('basket'), tint: '#e8f5e4', phone: '9000000101', offers: 'Free delivery above ₹300', category: 'fresh' },
  { id: 'STR-2', name: 'Oven Lane Bakery', type: 'Bakery', distance: 0.9, rating: 4.7, open: '8 AM to 9 PM', area: 'Station Road, Kuppam', image: cat('bread'), tint: '#fff0dc', phone: '9000000102', offers: 'Fresh loaves at 8 AM', category: 'fresh' },
  { id: 'STR-3', name: 'Care Plus Pharmacy', type: 'Pharmacy', distance: 1.1, rating: 4.5, open: '8 AM to 10 PM', area: 'Hospital Road, Kuppam', image: cat('pharmacy'), tint: '#ffe6e6', phone: '9000000103', offers: 'Prescription needed for medicines', category: null },
  { id: 'STR-4', name: 'Vidya Stationers', type: 'Stationery', distance: 1.3, rating: 4.4, open: '9 AM to 8 PM', area: 'College Road, Kuppam', image: cat('pencil'), tint: '#e3f0ff', phone: '9000000104', offers: '10% off on school sets', category: 'books' },
  { id: 'STR-5', name: 'Meena Textiles', type: 'Clothing', distance: 1.6, rating: 4.6, open: '10 AM to 9 PM', area: 'Bazaar Street, Kuppam', image: cat('saree'), tint: '#eee8ff', phone: '9000000009', offers: 'New festive sarees', sellerId: 'USR-9' },
  { id: 'STR-6', name: 'Lakshmi Hardware', type: 'Hardware', distance: 2.0, rating: 4.3, open: '9 AM to 8 PM', area: 'Krishnagiri Road, Kuppam', image: cat('toolbox'), tint: '#e8eef2', phone: '9000000106', offers: 'Tool rental available', category: 'auto' },
  { id: 'STR-7', name: 'Priya Digital Store', type: 'Electronics', distance: 2.4, rating: 4.7, open: '10 AM to 9 PM', area: 'Main Road, Kuppam', image: cat('monitor'), tint: '#ece8ff', phone: '9000000003', offers: 'Exchange old phones', sellerId: 'USR-3' },
  { id: 'STR-8', name: 'Green Nook Nursery', type: 'Plants', distance: 3.1, rating: 4.8, open: '7 AM to 6 PM', area: 'Palamaner Road, Kuppam', image: cat('plant'), tint: '#e4f4ec', phone: '9000000108', offers: 'Free repotting on Sundays', category: 'home' },
]

export const providers = [
  { id: 'SVC-1', name: 'Raju Electricals', service: 'Electrician', rating: 4.7, jobs: 312, from: 199, area: 'Kuppam town', image: cat('plug'), tint: '#fff0dc', skills: ['Wiring', 'Fan and light fitting', 'Inverter setup'] },
  { id: 'SVC-2', name: 'Kumar Plumbing Works', service: 'Plumber', rating: 4.5, jobs: 268, from: 249, area: 'Kuppam and nearby', image: cat('wrench'), tint: '#e3f0ff', skills: ['Leak repair', 'Tap and shower fitting', 'Motor pumps'] },
  { id: 'SVC-3', name: 'Shanti Tailoring', service: 'Tailor', rating: 4.8, jobs: 540, from: 99, area: 'Bazaar Street', image: cat('needle'), tint: '#ffe6f0', skills: ['Blouse stitching', 'Alterations', 'School uniforms'] },
  { id: 'SVC-4', name: 'QuickFix Appliances', service: 'Appliance repair', rating: 4.4, jobs: 190, from: 299, area: 'Within 10 km', image: cat('tv'), tint: '#e8eef2', skills: ['TV', 'Mixer', 'Washing machine'] },
  { id: 'SVC-5', name: 'ColourCraft Painters', service: 'Painter', rating: 4.6, jobs: 121, from: 999, area: 'Kuppam and Palamaner', image: cat('paint'), tint: '#eee8ff', skills: ['Interior walls', 'Waterproofing', 'Texture finish'] },
  { id: 'SVC-6', name: 'Two Wheel Doctor', service: 'Mechanic', rating: 4.5, jobs: 402, from: 149, area: 'Doorstep, within 8 km', image: cat('motorcycle'), tint: '#ffe9e4', skills: ['General service', 'Puncture', 'Battery'] },
  { id: 'SVC-7', name: 'Spotless Home Care', service: 'Cleaning', rating: 4.6, jobs: 233, from: 499, area: 'Kuppam town', image: cat('bucket'), tint: '#e1f1ff', skills: ['Deep cleaning', 'Kitchen', 'Water tank'] },
  { id: 'SVC-8', name: 'Anand Carpentry', service: 'Carpenter', rating: 4.7, jobs: 176, from: 349, area: 'Within 12 km', image: cat('door'), tint: '#f7ebe2', skills: ['Doors', 'Furniture repair', 'Modular shelves'] },
]

export const destinations = [
  { id: 'tirupati', name: 'Tirupati', state: 'Andhra Pradesh', tag: 'Pilgrimage', image: cat('temple'), sky: ['#fde7b8', '#f3b765'], from: 1499 },
  { id: 'ooty', name: 'Ooty', state: 'Tamil Nadu', tag: 'Hills', image: cat('mountain'), sky: ['#d8efe3', '#8cc7a8'], from: 3999 },
  { id: 'goa', name: 'Goa', state: 'Goa', tag: 'Beach', image: cat('beach'), sky: ['#d4efff', '#7cc4ee'], from: 6499 },
  { id: 'mysuru', name: 'Mysuru', state: 'Karnataka', tag: 'Heritage', image: cat('palace'), sky: ['#efe2ff', '#b99be8'], from: 2499 },
  { id: 'alappuzha', name: 'Alappuzha', state: 'Kerala', tag: 'Backwaters', image: cat('boat'), sky: ['#d5f3ef', '#79c9bf'], from: 5499 },
  { id: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', tag: 'Pilgrimage', image: cat('sunrise'), sky: ['#ffe0cf', '#f49a74'], from: 7999 },
]

export const cities = ['Kuppam', 'Tirupati', 'Bengaluru', 'Chennai', 'Hyderabad', 'Mysuru', 'Goa', 'Kochi', 'Varanasi', 'Vijayawada']

// Sample schedules. Not live inventory.
export const transport = {
  bus: [
    { id: 'BUS-1', name: 'Sample Express (AC Sleeper)', depart: '21:30', arrive: '05:45', duration: '8h 15m', fare: 899 },
    { id: 'BUS-2', name: 'Sample Super Luxury', depart: '07:00', arrive: '14:20', duration: '7h 20m', fare: 540 },
    { id: 'BUS-3', name: 'Sample Ordinary', depart: '10:15', arrive: '19:00', duration: '8h 45m', fare: 320 },
  ],
  train: [
    { id: 'TRN-1', name: 'Sample Superfast', depart: '06:10', arrive: '11:55', duration: '5h 45m', fare: 485 },
    { id: 'TRN-2', name: 'Sample Night Mail', depart: '22:40', arrive: '06:05', duration: '7h 25m', fare: 760 },
    { id: 'TRN-3', name: 'Sample Intercity', depart: '15:20', arrive: '21:30', duration: '6h 10m', fare: 210 },
  ],
  flight: [
    { id: 'FLT-1', name: 'Sample Air 201 (Non-stop)', depart: '08:25', arrive: '09:50', duration: '1h 25m', fare: 3899 },
    { id: 'FLT-2', name: 'Sample Air 317 (Non-stop)', depart: '18:05', arrive: '19:35', duration: '1h 30m', fare: 4450 },
    { id: 'FLT-3', name: 'Sample Air 440 (1 stop)', depart: '11:40', arrive: '16:15', duration: '4h 35m', fare: 3250 },
  ],
}

export const hotels = [
  { id: 'HTL-1', name: 'Hillview Residency', city: 'Tirupati', type: 'Hotel', rating: 4.4, price: 1899, sky: ['#fde7b8', '#f3b765'], image: cat('hotel'), amenities: ['Breakfast', 'Wi-Fi', 'Parking'] },
  { id: 'HTL-2', name: 'Lakeside Homestay', city: 'Ooty', type: 'Homestay', rating: 4.7, price: 2299, sky: ['#d8efe3', '#8cc7a8'], image: cat('house'), amenities: ['Kitchen', 'Garden', 'Wi-Fi'] },
  { id: 'HTL-3', name: 'Palm Beach Stay', city: 'Goa', type: 'Resort', rating: 4.5, price: 3999, sky: ['#d4efff', '#7cc4ee'], image: cat('beach'), amenities: ['Pool', 'Breakfast', 'Beach walk'] },
  { id: 'HTL-4', name: 'Palace View Inn', city: 'Mysuru', type: 'Hotel', rating: 4.3, price: 1699, sky: ['#efe2ff', '#b99be8'], image: cat('city'), amenities: ['Wi-Fi', 'Lift', 'Room service'] },
  { id: 'HTL-5', name: 'Backwater Houseboat', city: 'Alappuzha', type: 'Houseboat', rating: 4.8, price: 6499, sky: ['#d5f3ef', '#79c9bf'], image: cat('boat'), amenities: ['All meals', 'Private deck', 'AC'] },
  { id: 'HTL-6', name: 'Pilgrim Rest House', city: 'Varanasi', type: 'Guest house', rating: 4.2, price: 1199, sky: ['#ffe0cf', '#f49a74'], image: cat('house'), amenities: ['Vegetarian meals', 'Near ghats'] },
]

export const packages = [
  { id: 'PKG-1', name: 'Tirupati and Srikalahasti Yatra', kind: 'pilgrimage', days: '2 days, 1 night', price: 3499, image: cat('temple'), sky: ['#fde7b8', '#f3b765'], includes: ['Bus transfers', 'One night stay', 'Local guide'], note: 'Darshan tickets are not included. Book them on the official TTD website.' },
  { id: 'PKG-2', name: 'Kashi Spiritual Journey', kind: 'pilgrimage', days: '4 days, 3 nights', price: 14999, image: cat('sunrise'), sky: ['#ffe0cf', '#f49a74'], includes: ['Hotel stay', 'Ganga aarti visit', 'Airport pickup'], note: 'Temple services must be booked with the temple trust.' },
  { id: 'PKG-3', name: 'Ooty and Coonoor Weekend', kind: 'leisure', days: '3 days, 2 nights', price: 7999, image: cat('mountain'), sky: ['#d8efe3', '#8cc7a8'], includes: ['Hill stay', 'Sightseeing cab', 'Breakfast'] },
  { id: 'PKG-4', name: 'Goa Family Holiday', kind: 'leisure', days: '4 days, 3 nights', price: 18999, image: cat('beach'), sky: ['#d4efff', '#7cc4ee'], includes: ['Resort stay', 'Breakfast', 'North Goa tour'] },
  { id: 'PKG-5', name: 'Shirdi Darshan Trip', kind: 'pilgrimage', days: '3 days, 2 nights', price: 8499, image: cat('lotus'), sky: ['#fff0c9', '#e9bd5a'], includes: ['Train tickets assistance', 'Hotel stay', 'Local transfers'], note: 'Darshan passes are issued only by the Sansthan.' },
  { id: 'PKG-6', name: 'Kerala Backwaters Escape', kind: 'leisure', days: '3 days, 2 nights', price: 12999, image: cat('boat'), sky: ['#d5f3ef', '#79c9bf'], includes: ['Houseboat night', 'All meals', 'Kochi transfers'] },
]

/**
 * officialUrl holds only sites confirmed as the temple authority's own portal.
 * Where null, the UI says that a verified link is still pending.
 */
export const temples = [
  { id: 'tirumala', name: 'Sri Venkateswara Temple, Tirumala', deity: 'Lord Venkateswara', city: 'Tirupati', state: 'Andhra Pradesh', sky: ['#fde7b8', '#f0a94e'], authority: 'Tirumala Tirupati Devasthanams', officialUrl: 'https://ttdevasthanams.ap.gov.in', about: 'The hill temple of Lord Venkateswara, set among the seven hills of Tirumala, is among the most visited places of worship in the world.', reach: 'Nearest rail and air links are at Tirupati. Buses and taxis climb the ghat road to Tirumala.', tips: ['Carry the same photo ID used for booking', 'Follow the traditional dress guidance', 'Book rooms along with darshan where possible'] },
  { id: 'srikalahasti', name: 'Srikalahasteeswara Temple', deity: 'Lord Shiva', city: 'Srikalahasti', state: 'Andhra Pradesh', sky: ['#e6e0ff', '#a994e0'], authority: 'Andhra Pradesh Endowments Department', officialUrl: 'https://www.aptemples.ap.gov.in', about: 'Known for the Vayu Linga, one of the five elemental lingas of South India, on the banks of the Swarnamukhi river.', reach: 'About an hour by road from Tirupati, with a railway station in town.', tips: ['Often combined with a Tirupati visit', 'Ask at the temple counter about pooja timings'] },
  { id: 'kanipakam', name: 'Sri Varasiddhi Vinayaka Temple, Kanipakam', deity: 'Lord Ganesha', city: 'Kanipakam', state: 'Andhra Pradesh', sky: ['#ffe3cf', '#f0a077'], authority: 'Andhra Pradesh Endowments Department', officialUrl: 'https://www.aptemples.ap.gov.in', about: 'A much-loved Ganesha temple near Chittoor, where the deity is worshipped within a well.', reach: 'A short drive from Chittoor town. Buses also run from Tirupati.', tips: ['Festival days around Vinayaka Chavithi are very busy', 'Vehicle poojas are popular here'] },
  { id: 'kashi', name: 'Kashi Vishwanath Temple', deity: 'Lord Shiva', city: 'Varanasi', state: 'Uttar Pradesh', sky: ['#ffe0cf', '#f49a74'], authority: 'Shri Kashi Vishwanath Temple Trust', officialUrl: 'https://shrikashivishwanath.org', about: 'One of the twelve Jyotirlingas, close to the western bank of the Ganga in the old city of Varanasi.', reach: 'Varanasi is well connected by air and rail. The last stretch is on foot.', tips: ['Leave phones and bags in lockers', 'Pair the visit with the evening Ganga aarti'] },
  { id: 'shirdi', name: 'Shri Saibaba Samadhi Temple', deity: 'Sai Baba', city: 'Shirdi', state: 'Maharashtra', sky: ['#fff0c9', '#e9bd5a'], authority: 'Shree Saibaba Sansthan Trust, Shirdi', officialUrl: 'https://online.sai.org.in', about: 'The samadhi of Sai Baba draws devotees of many faiths to the town of Shirdi.', reach: 'Shirdi has its own airport and railway station. Buses run from Pune, Nashik and Mumbai.', tips: ['Rooms are offered by the Sansthan', 'Thursdays and holidays are crowded'] },
  { id: 'vaishnodevi', name: 'Shri Mata Vaishno Devi Shrine', deity: 'Mata Vaishno Devi', city: 'Katra', state: 'Jammu and Kashmir', sky: ['#dcecff', '#8db7e6'], authority: 'Shri Mata Vaishno Devi Shrine Board', officialUrl: 'https://maavaishnodevi.org', about: 'A cave shrine in the Trikuta hills, reached by a trek from the town of Katra.', reach: 'Katra has a railway station. The nearest airport is Jammu.', tips: ['Register for the yatra before you start', 'Carry warm layers in every season'] },
  { id: 'somnath', name: 'Somnath Temple', deity: 'Lord Shiva', city: 'Prabhas Patan', state: 'Gujarat', sky: ['#d4efff', '#74b8e0'], authority: 'Shree Somnath Trust', officialUrl: 'https://somnath.org', about: 'A Jyotirlinga shrine on the shore of the Arabian Sea, rebuilt many times through history.', reach: 'The nearest major railhead is Veraval, a few kilometres away.', tips: ['Stay for the evening aarti by the sea', 'Trust guest houses are close by'] },
  { id: 'meenakshi', name: 'Meenakshi Amman Temple', deity: 'Goddess Meenakshi and Lord Sundareswarar', city: 'Madurai', state: 'Tamil Nadu', sky: ['#d9f1e4', '#84c4a1'], authority: 'Tamil Nadu HR & CE Department', officialUrl: null, about: 'A living temple city at the heart of Madurai, famous for its painted gopurams and pillared halls.', reach: 'Madurai has an airport and a major railway junction.', tips: ['See the thousand-pillar hall', 'Evenings are cooler for a visit'] },
]
