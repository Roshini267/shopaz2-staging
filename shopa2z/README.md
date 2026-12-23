# ShopA2Z

**Everything You Need. One Destination.**

An all-in-one marketplace front end: shopping, a farmer marketplace, local stores and services, travel, temple information, community buying and rewards, with dashboards for farmers, sellers, delivery partners and admins.

This is a working React application that runs on demo data in the browser. It has no backend yet. The data layer is separate from the UI, so an API and MongoDB can be added without rewriting pages.

## Run it

Needs Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

Open the address shown in the terminal (normally http://localhost:5173).

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint the source |

## Demo accounts

All use the password `Demo@123`. The login page can fill these in for you.

| Role | Email | Mobile | Opens |
| --- | --- | --- | --- |
| Customer | customer@shopa2z.demo | 9000000001 | `/` |
| Farmer | farmer@shopa2z.demo | 9000000002 | `/farmer/dashboard` |
| Seller | seller@shopa2z.demo | 9000000003 | `/seller/dashboard` |
| Delivery Partner | delivery@shopa2z.demo | 9000000004 | `/delivery/dashboard` |
| Admin | admin@shopa2z.demo | 9000000005 | `/admin` |
| Super Admin | superadmin@shopa2z.demo | 9000000006 | `/admin` |

- One-time code for Forgot password: `246810`
- Demo card: `4111 1111 1111 1111`, any future expiry, any 3 digits. Other card numbers are refused on purpose.
- Coupons: `WELCOME10`, `FRESH50`, `A2Z500`

**Demo login is not secure.** Accounts live in the browser, and roles are checked only in the UI. Do not launch with it.

## Try the full story

1. Log in as **Customer** and buy tomatoes and headphones. You get two orders, one per seller.
2. Log in as **Farmer**, open Orders, accept the tomatoes and hand them to delivery.
3. Log in as **Delivery Partner**, start the delivery and mark it delivered.
4. Back as **Customer**, the tracking page has moved and reward points have arrived. The farmer now has a pending settlement.
5. Log in as **Seller** and add a product. It stays hidden until **Admin** approves it under Products.
6. Log out, register as a farmer, then approve the application as **Admin** under Verification.

**Reset demo data** in the footer restores the samples.

## Pages

| # | Page | Route |
| --- | --- | --- |
| 1 | Homepage | `/` |
| 2 | All Categories | `/categories` |
| 3 | Product Listing | `/shop` (filters live in the URL) |
| 4 | Product Details | `/product/:id` |
| 5 | Search Results | `/search?q=` |
| 6 | Shopping Cart | `/cart` |
| 7 | Checkout | `/checkout` |
| 8 | Payment | `/payment` |
| 9 | Wishlist | `/wishlist` |
| 10 | My Account | `/account` |
| 11 | My Orders | `/orders` |
| 12 | Order Tracking | `/orders/:id/track` |
| 13 | Returns & Refunds | `/returns` |
| 14 | Farmer Marketplace | `/farmers` |
| 15 | Farmer Registration | `/farmer/register` |
| 16 | Farmer Dashboard | `/farmer/dashboard` |
| 17 | Add Produce | `/farmer/add-produce` |
| 18 | Market Price Intelligence | `/market-prices` |
| 19 | Produce Details | `/produce/:id` |
| 20 | Farmer Orders | `/farmer/orders` |
| 21 | Farmer Earnings | `/farmer/earnings` |
| 22 | Seller Registration | `/seller/register` |
| 23 | Seller Dashboard | `/seller/dashboard` |
| 24 | Add Products | `/seller/add-product` |
| 25 | Inventory Management | `/seller/inventory` |
| 26 | Seller Orders | `/seller/orders` |
| 27 | Sales Analytics | `/seller/analytics` |
| 28 | Local Stores | `/local-stores` |
| 29 | Local Services | `/local-services` |
| 30 | Travel Homepage | `/travel` |
| 31 | Transport Discovery | `/travel/transport` |
| 32 | Hotels & Packages | `/travel/hotels` |
| 33 | Temple & Spiritual | `/temples` |
| 34 | Darshan Information | `/darshan`, `/darshan/:id` |
| 35 | Community Buying | `/community` |
| 36 | Rewards | `/rewards` |
| 37 | Admin Dashboard | `/admin` |
| 38 | User Management | `/admin/users` |
| 39 | Verification | `/admin/verification` |
| 40 | Product Management | `/admin/products` |
| 41 | Order & Delivery Management | `/admin/orders` |
| 42 | Complaints & Disputes | `/admin/complaints` |
| 43 | Payments & Settlements | `/admin/payments` |
| 44 | Analytics & Reports | `/admin/reports` |
| 45 | Help Centre | `/help` |
| 46 | About & Contact | `/about` |

Also: `/login`, `/register`, `/forgot-password`, `/verify-otp`, `/reset-password`, `/registration-success`, `/logout`, `/deals`, `/order-success`, `/farmer/listings`, `/delivery/dashboard`, `/app`, `/privacy`, `/terms` and a not-found page.

## Stack

React 19, Vite 8, JavaScript, Tailwind CSS 4, React Router 7, Lucide icons, `qrcode.react`, and the Figtree font (bundled, so no font CDN). Charts are small in-house SVG components.

## Structure

```
public/assets/        logo and images
src/
  components/         common, layout, navigation, products, forms, dashboard, charts, travel
  context/            Auth, Shop (cart, wishlist, location) and Toast
  data/               sample data, one file per area
  hooks/              useQuery, useForm, useStored, usePageTitle
  pages/              one file per page, grouped by module
  routes/             route table and role guard
  services/           the only code that reads or writes data
  utils/              formatting, validation, pricing, roles, stats
docs/MONGODB_INTEGRATION.md
```

## What is simulated

| Area | Now | To make it real |
| --- | --- | --- |
| Data | `localStorage` through `services/mockDb.js` | REST API + MongoDB |
| Login, OTP, Google | In-browser demo | Auth API, SMS or email provider, Google client ID |
| Payments, refunds, settlements | Records only, no money | Payment gateway, verified on the server |
| Crop identification | Main-colour guess, **not AI** | Vision API in `services/cropService.js` |
| Market prices | Generated sample series | AGMARKNET / e-NAM adapter behind `marketService` |
| Bus, train, flight, hotels | Sample lists + enquiry form | Partner APIs |
| Darshan | Links to temple authorities, no tickets | Authorised feeds only |
| Shops, distance, live tracking | Sample shops | Maps and location API |
| Email, SMS, app downloads | Not connected | Provider accounts |

## Deploy

1. `npm run build`
2. Upload `dist/` to any static host.
3. Send every unknown path to `index.html`, so refreshing a page works. `public/_redirects` (Netlify, Cloudflare Pages) and `vercel.json` (Vercel) already do this. For Nginx: `try_files $uri /index.html;`

Before a public launch: connect real authentication and server-side role checks, replace the demo contact details and legal text, and remove the demo accounts.

Next: [docs/MONGODB_INTEGRATION.md](docs/MONGODB_INTEGRATION.md). Image sources: [CREDITS.md](CREDITS.md).
