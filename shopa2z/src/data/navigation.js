import { Bus, CalendarDays, ChartLine, CircleQuestionMark, Flame, Gift, Hotel, House, Info, Landmark, Leaf, MapPin, Plane, ShoppingBag, Sprout, Store, Tractor, UserPlus, Users, Wrench } from 'lucide-react'

export const mainNav = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop', items: [
    { label: 'All products', to: '/shop', icon: ShoppingBag }, { label: 'All categories', to: '/categories', icon: House }, { label: 'Electronics', to: '/shop?category=electronics', icon: Flame }, { label: 'Fashion', to: '/shop?category=fashion', icon: Gift },
  ] },
  { label: 'Fresh & Farmers', to: '/farmers', icon: Leaf, color: 'text-[#5ecb6b]', items: [
    { label: 'Farmer Marketplace', to: '/farmers', icon: Tractor }, { label: 'Buy fresh produce', to: '/shop?category=fresh', icon: Leaf }, { label: 'Market prices', to: '/market-prices', icon: ChartLine }, { label: 'Join as Farmer', to: '/farmer/register', icon: Sprout },
  ] },
  { label: 'Local Stores', to: '/local-stores', icon: Store, color: 'text-[#5ecb6b]' },
  { label: 'Travel & Booking', to: '/travel', icon: Plane, color: 'text-[#5bb8ff]', items: [
    { label: 'Travel home', to: '/travel', icon: Plane }, { label: 'Bus, train and flight', to: '/travel/transport', icon: Bus }, { label: 'Hotels & packages', to: '/travel/hotels', icon: Hotel },
  ] },
  { label: 'Temple & Spiritual', to: '/temples', icon: Landmark, color: 'text-[#ffab4a]', items: [
    { label: 'Discover temples', to: '/temples', icon: Landmark }, { label: 'Darshan information', to: '/darshan', icon: CalendarDays }, { label: 'Pooja essentials', to: '/shop?category=spiritual', icon: Gift },
  ] },
  { label: 'Deals', to: '/deals', icon: Flame, color: 'text-[#ff8b3d]' },
  { label: 'More', items: [
    { label: 'Community buying', to: '/community', icon: Users }, { label: 'ShopA2Z Rewards', to: '/rewards', icon: Gift }, { label: 'Local services', to: '/local-services', icon: Wrench }, { label: 'Become a Seller', to: '/seller/register', icon: UserPlus }, { label: 'Track an order', to: '/orders', icon: MapPin }, { label: 'Help Centre', to: '/help', icon: CircleQuestionMark }, { label: 'About & Contact', to: '/about', icon: Info },
  ] },
]

export const footerGroups = [
  { title: 'Shop', links: [['Fashion', '/shop?category=fashion'], ['Electronics', '/shop?category=electronics'], ['Fresh & Groceries', '/shop?category=fresh'], ['Home & Living', '/shop?category=home'], ['All categories', '/categories'], ["Today's deals", '/deals']] },
  { title: 'Farmers & Sellers', links: [['Farmer Marketplace', '/farmers'], ['Join as Farmer', '/farmer/register'], ['Market prices', '/market-prices'], ['Become a Seller', '/seller/register'], ['Local Stores', '/local-stores'], ['Community buying', '/community']] },
  { title: 'Travel & Temples', links: [['Travel & Booking', '/travel'], ['Bus, train and flight', '/travel/transport'], ['Hotels & packages', '/travel/hotels'], ['Temple & Spiritual', '/temples'], ['Darshan information', '/darshan']] },
  { title: 'Customer Support', links: [['Help Centre', '/help'], ['Track an order', '/orders'], ['Returns & refunds', '/returns'], ['About ShopA2Z', '/about'], ['Contact us', '/about#contact'], ['ShopA2Z Rewards', '/rewards']] },
]
