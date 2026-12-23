import { daysAgo } from '@/utils/format'

const cat = (n) => `/assets/images/catalog/${n}.webp`
const photo = (n) => `/assets/images/products/${n}.webp`

export const sellers = {
  digital: ['USR-3', 'Priya Digital Store'],
  textiles: ['USR-9', 'Meena Textiles'],
  home: ['USR-10', 'HomeNest Living'],
  ramesh: ['USR-2', 'Ramesh Gowda'],
  lakshmi: ['USR-7', 'Lakshmi Devi'],
  suresh: ['USR-8', 'Suresh Babu'],
}

let n = 0
const make = (o, seller) => {
  n += 1
  const [sellerId, sellerName] = sellers[seller]
  return { id: `PRD-${100 + n}`, status: 'Live', createdAt: daysAgo(120 - n), sellerId, sellerName, ...o }
}

// name, category, brand, price, mrp, rating, reviews, stock, image, description, specs, extra
const product = (seller, name, category, brand, price, mrp, rating, reviews, stock, image, description, specs = {}, extra = {}) =>
  make({ kind: 'product', name, category, brand, price, mrp, rating, reviews, stock, image, images: [image], unit: 'piece', description, specs, warranty: 'Seller replacement within 7 days if damaged or defective', ...extra }, seller)

const produce = (seller, name, sub, price, stock, image, location, variety, grade = 'A', unit = 'kg', extra = {}) =>
  make({ kind: 'produce', name, sub, category: 'fresh', brand: 'Farm Direct', price, mrp: price, rating: 4.6, reviews: 120 + n * 7, stock, image, images: [image], unit, location, variety, grade, harvestedAt: daysAgo(1), description: `${name} grown at ${location} and sold directly by the farmer. Sorted by hand, packed on the morning of dispatch.`, specs: { Variety: variety, Grade: grade, Origin: location, 'Best before': '4 to 6 days from delivery' }, warranty: 'Report quality issues within 24 hours for a refund', ...extra }, seller)

const year = { warranty: '1 year manufacturer warranty' }
const deal = { deal: true }

export const products = [
  // Today's Best Deals
  product('digital', 'Wireless Headphones', 'electronics', 'SoundPeak', 1799, 2999, 4.5, 2300, 42, photo('headphones'), 'Over-ear wireless headphones with soft cushions and up to 40 hours of playback on a single charge.', { Battery: '40 hours', Bluetooth: '5.3', Weight: '240 g', Colour: 'Black' }, { ...deal, ...year }),
  product('digital', 'Smart Watch', 'electronics', 'FitEdge', 2599, 3999, 4.4, 1800, 30, photo('smart-watch'), 'Everyday smart watch with heart-rate tracking, call alerts and a bright square display.', { Display: '1.9 inch', Battery: '7 days', 'Water rating': 'IP68', Colour: 'Black' }, { ...deal, ...year }),
  product('textiles', 'Running Shoes', 'fashion', 'StrideOn', 1499, 2999, 4.6, 3200, 55, photo('running-shoes'), 'Cushioned running shoes with a breathable knit upper and a grippy sole for road runs.', { Upper: 'Knit mesh', Sole: 'EVA', Sizes: 'UK 6 to 11', Colour: 'Black' }, deal),
  product('digital', 'Smartphone 5G', 'mobiles', 'Nova', 12999, 17999, 4.6, 3200, 25, photo('smartphone'), 'A slim 5G phone with a smooth display, dual camera and all-day battery.', { RAM: '8 GB', Storage: '128 GB', Battery: '5000 mAh', Network: '5G' }, { ...deal, ...year }),
  product('digital', 'Laptop (i5, 16GB)', 'electronics', 'CoreBook', 42999, 62999, 4.7, 1200, 9, photo('laptop'), 'A light 15-inch laptop for study and office work, with fast storage and 16 GB of memory.', { Processor: 'Intel Core i5', Memory: '16 GB', Storage: '512 GB SSD', Display: '15.6 inch FHD' }, { ...deal, ...year }),
  product('home', 'Air Fryer 4.5L', 'appliances', 'KitchenJoy', 3299, 5999, 4.6, 4400, 18, photo('air-fryer'), 'Crisp snacks with less oil. A 4.5 litre basket that suits a family of four.', { Capacity: '4.5 L', Power: '1400 W', Timer: '30 minutes', Colour: 'Black' }, { ...deal, ...year }),

  // Fresh from our Farmers
  produce('ramesh', 'Fresh Tomatoes', 'from Local Farmers', 28, 420, photo('tomatoes'), 'Gudupalle, Chittoor', 'Sahoo'),
  produce('ramesh', 'Onions', 'Farm Fresh', 32, 600, photo('onions'), 'Gudupalle, Chittoor', 'Bellary Red'),
  produce('lakshmi', 'Potatoes', 'Naturally Grown', 24, 510, photo('potatoes'), 'Santhipuram, Chittoor', 'Kufri Jyoti'),
  produce('lakshmi', 'Carrots', 'Rich in Nutrients', 36, 180, photo('carrots'), 'Santhipuram, Chittoor', 'Nantes'),
  produce('suresh', 'Bananas', 'Direct from Farm', 44, 150, photo('bananas'), 'Palamaner, Chittoor', 'Robusta', 'A', 'dozen'),
  produce('suresh', 'Mangoes', 'Seasonal Fresh', 120, 90, photo('mangoes'), 'Palamaner, Chittoor', 'Banganapalli'),
  produce('ramesh', 'Brinjal', 'Picked Today', 30, 140, cat('brinjal'), 'Gudupalle, Chittoor', 'Long Purple'),
  produce('ramesh', 'Green Capsicum', 'Crisp & Firm', 48, 95, cat('capsicum'), 'Gudupalle, Chittoor', 'Indra'),
  produce('lakshmi', 'Broccoli', 'Polyhouse Grown', 90, 40, cat('broccoli'), 'Santhipuram, Chittoor', 'Green Magic'),
  produce('lakshmi', 'Sweet Corn', 'Sweet & Tender', 22, 260, cat('corn'), 'Santhipuram, Chittoor', 'Sugar 75', 'A', 'piece'),
  produce('suresh', 'Coconut', 'Tender & Full', 35, 300, cat('coconut'), 'Palamaner, Chittoor', 'East Coast Tall', 'A', 'piece'),
  produce('suresh', 'Watermelon', 'Naturally Sweet', 18, 220, cat('watermelon'), 'Palamaner, Chittoor', 'Kiran'),
  produce('lakshmi', 'Cucumber', 'Cool & Crunchy', 26, 160, cat('cucumber'), 'Santhipuram, Chittoor', 'Malini', 'B'),
  produce('ramesh', 'Red Chilli', 'Guntur Spice', 60, 70, cat('chilli'), 'Gudupalle, Chittoor', 'Teja'),
  produce('suresh', 'Lemon', 'Juicy', 70, 85, cat('lemon'), 'Palamaner, Chittoor', 'Kagzi'),
  produce('lakshmi', 'Garlic', 'Sun Dried', 140, 60, cat('garlic'), 'Santhipuram, Chittoor', 'Local White'),
  produce('suresh', 'Black Grapes', 'Seedless', 95, 75, cat('grapes'), 'Palamaner, Chittoor', 'Sharad'),
  produce('ramesh', 'Groundnuts', 'Shell On', 85, 200, cat('peanuts'), 'Gudupalle, Chittoor', 'K6'),

  // Groceries
  product('home', 'Raw Forest Honey 500g', 'fresh', 'Hillside', 349, 450, 4.7, 860, 64, cat('honey'), 'Unprocessed multi-flower honey, filtered once and bottled.', { Weight: '500 g', Type: 'Multi-flower' }),
  product('home', 'Farm Eggs (12)', 'fresh', 'Hillside', 96, 110, 4.5, 540, 80, cat('eggs'), 'A dozen brown eggs from free-roaming hens.', { Count: '12', Type: 'Brown' }),
  product('home', 'Whole Wheat Bread', 'fresh', 'Oven Lane', 45, 50, 4.3, 320, 36, cat('bread'), 'Soft whole wheat loaf baked the same morning.', { Weight: '400 g' }),

  // Fashion
  product('textiles', 'Silk Blend Saree', 'fashion', 'Meena', 2199, 3499, 4.6, 940, 22, cat('saree'), 'Lightweight silk blend saree with a contrast border and matching blouse piece.', { Fabric: 'Silk blend', Length: '5.5 m + blouse', Care: 'Dry clean' }),
  product('textiles', 'Cotton T-Shirt', 'fashion', 'Threadly', 399, 799, 4.2, 2100, 140, cat('tshirt'), 'Soft 180 GSM cotton tee with a regular fit.', { Fabric: '100% cotton', Fit: 'Regular', Sizes: 'S to XXL' }),
  product('textiles', 'Slim Fit Jeans', 'fashion', 'Threadly', 999, 1999, 4.3, 1500, 88, cat('jeans'), 'Stretch denim jeans that hold their shape through the day.', { Fabric: 'Cotton stretch', Fit: 'Slim', Sizes: '28 to 40' }),
  product('textiles', 'Formal Striped Shirt', 'fashion', 'Threadly', 849, 1499, 4.1, 620, 47, cat('shirt'), 'Wrinkle-resistant striped shirt for office days.', { Fabric: 'Cotton blend', Fit: 'Regular' }),
  product('textiles', 'Leather Handbag', 'fashion', 'Meena', 1599, 2799, 4.4, 430, 19, cat('handbag'), 'Structured handbag with two compartments and a zip pocket.', { Material: 'Vegan leather', Compartments: '2' }),
  product('textiles', 'School Backpack', 'fashion', 'TrailMate', 899, 1599, 4.5, 1750, 63, cat('backpack'), 'Water-resistant 28 litre backpack with padded straps.', { Capacity: '28 L', Material: 'Polyester' }),
  product('textiles', 'Classic Sunglasses', 'fashion', 'StrideOn', 599, 1299, 4.0, 380, 71, cat('sunglasses'), 'UV400 lenses in a light frame.', { Lens: 'UV400', Frame: 'TR90' }),
  product('textiles', 'Trekking Boots', 'fashion', 'TrailMate', 2499, 3999, 4.5, 610, 14, cat('boots'), 'Ankle-height boots with a lugged sole for trails.', { Upper: 'Suede', Sole: 'Rubber' }),

  // Electronics & mobiles
  product('digital', 'Mirrorless Camera', 'electronics', 'Optica', 48999, 58999, 4.7, 290, 5, cat('camera'), 'Compact 24 MP camera with a kit lens, good for travel and family events.', { Sensor: '24 MP APS-C', Video: '4K 30fps' }, year),
  product('digital', 'Wireless Keyboard', 'electronics', 'KeyLine', 1299, 1999, 4.4, 980, 58, cat('keyboard'), 'Quiet low-profile keys with a two-year battery life.', { Connection: '2.4 GHz + Bluetooth', Layout: 'Full size' }, year),
  product('digital', 'Silent Mouse', 'electronics', 'KeyLine', 549, 999, 4.3, 1340, 4, cat('mouse'), 'Click-quiet wireless mouse with adjustable DPI.', { DPI: '800 to 1600', Battery: '12 months' }, year),
  product('digital', '27 inch Monitor with Keyboard', 'electronics', 'CoreBook', 11999, 16999, 4.6, 720, 12, cat('monitor'), 'Full HD IPS monitor with slim bezels and eye-care mode.', { Size: '27 inch', Panel: 'IPS', Refresh: '100 Hz' }, year),
  product('digital', 'Game Controller', 'electronics', 'PlayGrid', 1999, 2999, 4.5, 860, 27, cat('gamepad'), 'Wireless controller for PC and Android with dual vibration.', { Battery: '20 hours', Platforms: 'PC, Android' }, year),
  product('digital', 'Portable Speaker', 'electronics', 'SoundPeak', 1499, 2499, 4.4, 1900, 33, cat('radio'), 'Splash-proof speaker with deep bass for small gatherings.', { Output: '16 W', Battery: '12 hours' }, year),
  product('digital', 'Rechargeable Battery Pack', 'mobiles', 'Nova', 799, 1299, 4.4, 2700, 49, cat('battery'), 'Long-life rechargeable pack for torches, remotes and toys.', { Capacity: '2500 mAh', Pack: '4 cells' }, year),
  product('digital', 'Smartphone Lite', 'mobiles', 'Nova', 7999, 9999, 4.2, 1450, 38, cat('phone'), 'A dependable first smartphone with a big battery and clean software.', { RAM: '4 GB', Storage: '64 GB', Battery: '5000 mAh' }, year),
  product('digital', 'Fast Charger 33W', 'mobiles', 'Nova', 699, 1199, 4.3, 880, 0, cat('plug'), 'Compact 33 W wall charger with a USB-C cable in the box.', { Output: '33 W', Cable: 'USB-C, 1 m' }, year),

  // Home, furniture, appliances
  product('home', 'Dinner Set (18 pcs)', 'home', 'HomeNest', 1899, 2999, 4.4, 510, 24, cat('plate'), 'Microwave-safe dinner set for six in a soft glaze.', { Pieces: '18', Material: 'Stoneware' }),
  product('home', 'Non-stick Fry Pan', 'home', 'KitchenJoy', 749, 1299, 4.3, 1260, 52, cat('pan'), 'Even-heating 26 cm pan for gas and induction.', { Diameter: '26 cm', Induction: 'Yes' }),
  product('home', 'Ceramic Teapot', 'home', 'HomeNest', 649, 999, 4.5, 340, 31, cat('teapot'), 'A one-litre teapot with a built-in strainer.', { Capacity: '1 L', Material: 'Ceramic' }),
  product('home', 'Wall Mirror', 'home', 'HomeNest', 1299, 1999, 4.2, 210, 17, cat('mirror'), 'Oval wall mirror with a warm gold frame.', { Size: '60 x 45 cm' }),
  product('home', 'Indoor Plant with Pot', 'home', 'GreenNook', 299, 499, 4.6, 890, 46, cat('plant'), 'Low-maintenance plant that arrives potted and ready.', { Height: '25 cm', Light: 'Indirect' }),
  product('home', 'Scented Candle', 'home', 'HomeNest', 249, 399, 4.3, 440, 75, cat('candle'), 'Soy wax candle with sandalwood notes.', { 'Burn time': '30 hours' }),
  product('home', 'LED Bulb 12W (Pack of 4)', 'home', 'BrightCo', 399, 699, 4.5, 3100, 120, cat('bulb'), 'Bright, energy-saving bulbs for every room.', { Power: '12 W', Base: 'B22' }, year),
  product('home', 'Queen Size Bed', 'furniture', 'HomeNest', 16999, 24999, 4.5, 260, 6, cat('bed'), 'Engineered wood bed with under-bed storage.', { Size: 'Queen', Storage: 'Yes' }, year),
  product('home', 'Solid Wood Chair', 'furniture', 'HomeNest', 2499, 3999, 4.4, 330, 21, cat('chair'), 'Sheesham wood dining chair with a natural finish.', { Material: 'Sheesham wood' }, year),
  product('home', '3-Seater Sofa', 'furniture', 'HomeNest', 21999, 32999, 4.3, 180, 3, cat('sofa'), 'Deep, comfortable sofa in stain-resistant fabric.', { Seats: '3', Fabric: 'Polyester blend' }, year),
  product('digital', 'Compact LED TV 24 inch', 'appliances', 'VisionPlus', 7999, 11999, 4.5, 2050, 11, cat('tv'), 'A compact HD television for kitchens and small rooms.', { Size: '24 inch', Resolution: 'HD Ready' }, year),
  product('digital', 'Ink Tank Printer', 'appliances', 'Optica', 12499, 15999, 4.3, 640, 8, cat('printer'), 'Low-cost printing with refillable tanks, scanner and copier.', { Functions: 'Print, scan, copy', Connection: 'Wi-Fi' }, year),

  // Beauty
  product('textiles', 'Matte Lipstick', 'beauty', 'Aura', 349, 599, 4.4, 1980, 92, cat('lipstick'), 'Long-wear matte shade with a comfortable finish.', { Shade: 'Rose red', Weight: '3.5 g' }),
  product('textiles', 'Aloe Body Lotion', 'beauty', 'Aura', 275, 399, 4.5, 1420, 67, cat('lotion'), 'Light, non-greasy lotion for daily use.', { Volume: '400 ml' }),
  product('textiles', 'Handmade Soap (Pack of 3)', 'beauty', 'GreenNook', 199, 299, 4.6, 730, 84, cat('soap'), 'Cold-pressed soaps with coconut oil.', { Pack: '3 x 100 g' }),

  // Toys, sports, books, auto, spiritual
  product('home', 'Teddy Bear 60cm', 'toys', 'Cuddles', 699, 1299, 4.7, 1650, 40, cat('teddy'), 'Soft, washable teddy that children love to carry around.', { Height: '60 cm', Age: '3+' }),
  product('home', 'Jigsaw Puzzle 200 pcs', 'toys', 'BrainBox', 349, 599, 4.4, 480, 35, cat('puzzle'), 'Colourful puzzle that builds focus and patience.', { Pieces: '200', Age: '6+' }),
  product('home', 'Toy Train Set', 'toys', 'BrainBox', 1199, 1999, 4.5, 390, 16, cat('train'), 'Battery-powered engine with two metres of track.', { Age: '4+', Batteries: '2 x AA' }),
  product('textiles', 'Cricket Bat (Kashmir Willow)', 'sports', 'StrideOn', 1499, 2499, 4.5, 920, 26, cat('cricket'), 'Full-size bat with a thick edge and cane handle.', { Willow: 'Kashmir', Size: 'Short handle' }),
  product('textiles', 'Football Size 5', 'sports', 'StrideOn', 599, 999, 4.4, 1100, 44, cat('football'), 'Machine-stitched ball for grass and turf.', { Size: '5' }),
  product('home', 'City Bicycle 26T', 'sports', 'TrailMate', 8999, 12999, 4.3, 310, 7, cat('bicycle'), 'Comfortable city bicycle with front suspension.', { Wheel: '26 inch', Gears: 'Single speed' }, year),
  product('digital', 'Tool Box Kit', 'auto', 'MechPro', 1299, 1999, 4.4, 560, 23, cat('toolbox'), 'Forty-six essential tools in a sturdy case.', { Pieces: '46' }),
  product('digital', 'Emergency LED Torch', 'auto', 'BrightCo', 449, 799, 4.3, 870, 58, cat('torch'), 'Rechargeable torch with an SOS mode for the glovebox.', { Range: '300 m', Charging: 'USB-C' }),
  product('digital', 'Safety Helmet', 'two-wheelers', 'MechPro', 1199, 1799, 4.5, 1240, 29, cat('helmet'), 'Hard-shell helmet with a removable inner lining.', { Sizes: 'M, L, XL' }),
  product('home', 'Ruled Notebooks (Set of 6)', 'books', 'PageTurn', 299, 420, 4.5, 1310, 97, cat('notebook'), 'Smooth 70 GSM paper, 180 pages each.', { Pages: '180 x 6' }),
  product('home', 'Story Collection (3 books)', 'books', 'PageTurn', 499, 899, 4.7, 540, 33, cat('books'), 'Three illustrated folk-tale volumes for young readers.', { Volumes: '3', Age: '7+' }),
  product('textiles', 'Brass Diya', 'spiritual', 'Deepam', 349, 549, 4.8, 1120, 60, cat('diya'), 'Hand-finished brass lamp for daily pooja.', { Material: 'Brass', Height: '6 cm' }),
  product('textiles', 'Pooja Bell', 'spiritual', 'Deepam', 299, 449, 4.6, 610, 42, cat('bell'), 'A clear-toned brass bell.', { Material: 'Brass' }),
  product('textiles', 'Sandalwood Mala', 'spiritual', 'Deepam', 459, 699, 4.6, 380, 37, cat('beads'), 'A 108-bead mala for japa and meditation.', { Beads: '108' }),
  // Waiting for moderation, so the admin queue is not empty
  product('digital', 'Street Skateboard', 'sports', 'TrailMate', 1899, 2999, 0, 0, 20, cat('skateboard'), 'Maple deck with smooth wheels for beginners.', { Deck: 'Maple', Length: '31 inch' }, { ...year, status: 'Pending' }),
  product('textiles', 'Woollen Scarf', 'fashion', 'Meena', 449, 799, 0, 0, 30, cat('scarf'), 'Warm woven scarf for winter evenings.', { Fabric: 'Wool blend' }, { status: 'Pending' }),
]

export const reviews = [
  { id: 'REV-1', productId: '*', name: 'Rahul V.', rating: 5, text: 'Arrived a day early and exactly as shown. Packaging was neat.', date: daysAgo(6) },
  { id: 'REV-2', productId: '*', name: 'Sneha P.', rating: 4, text: 'Good value for the price. Would buy again.', date: daysAgo(14) },
]
