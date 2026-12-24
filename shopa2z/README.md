# ShopEZ

**Everything You Need. One Destination.**

An all-in-one full-stack marketplace platform bringing shopping, a farmer marketplace, local stores and services, travel, temple information, community buying, reviews, complaints, coupons and rewards together with dedicated dashboards for customers, farmers, sellers, delivery partners, administrators and super administrators.

- **Frontend:** React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios, Lucide icons, `qrcode.react`, bundled Figtree font.
- **Backend (`server/`):** Node.js, Express 4, MongoDB/Mongoose 9, JWT + HTTP-only cookies, bcryptjs, Helmet, CORS, rate limiting, Multer uploads.

## Quick start

Requires Node.js 20.19 or newer.

### 1. Frontend

```bash
npm install
npm run dev
```

Open the URL printed in the terminal (typically `http://localhost:5173`).

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Serve `dist/` locally |
| `npm run lint` | Run `oxlint` across frontend source |

### 2. Backend (`server/`)

```bash
cd server
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Express API with `node --watch src/server.js` |
| `npm start` | Start Express API (`node src/server.js`) |
| `npm test` | Run backend tests (`node --test`) |
| `npm run seed` | Seed core categories and default platform settings (idempotent) |
| `npm run seed:catalog` | Seed catalog items (idempotent) |
| `npm run verify:db` | Verify MongoDB connectivity |
| `npm run bootstrap:admin` | Provision an administrator account interactively |

Health endpoints (default port `5000`):
- `GET /api/v1/health` — API status and database state
- `GET /api/v1/health/ready` — Readiness check (`200` only when MongoDB is connected)

## Environment modes & database isolation

Copy `.env.example` to `.env.local` (frontend) and `server/.env.example` to `server/.env` (backend). **Never commit `.env` files or credentials.**

- **Frontend (`VITE_USE_MOCK`):**
  - `VITE_USE_MOCK=false` with `VITE_API_BASE_URL=http://localhost:5000/api/v1` connects to the live Express API.
  - `VITE_USE_MOCK=true` runs purely in the browser against `localStorage` demo data (`src/services/mockDb.js`).
- **Database isolation during rebuild/development:**
  - Development and rebuild testing target an isolated `shopez_dev` database (with a dedicated least-privilege database user such as `shopez_dev_app`).
  - Do **not** point local development tests at the production `shopez` database.

## Demo accounts (mock mode only)

Only active when `VITE_USE_MOCK=true` (all use `Demo@123`):

| Role | Email | Opens |
| --- | --- | --- |
| Customer | `customer@shopa2z.demo` | `/` |
| Farmer | `farmer@shopa2z.demo` | `/farmer/dashboard` |
| Seller | `seller@shopa2z.demo` | `/seller/dashboard` |
| Delivery Partner | `delivery@shopa2z.demo` | `/delivery/dashboard` |
| Admin | `admin@shopa2z.demo` | `/admin` |
| Super Admin | `superadmin@shopa2z.demo` | `/admin` |

**Demo login is not secure and is hidden in live API mode (`VITE_USE_MOCK=false`).**

## Major pages & routes

- **Shopping:** `/`, `/categories`, `/shop`, `/product/:id`, `/search`, `/deals`, `/cart`, `/checkout`, `/payment`, `/order-success`, `/wishlist`
- **Customer:** `/account`, `/orders`, `/orders/:id/track`, `/returns`, `/rewards`, `/community`
- **Auth:** `/login`, `/register`, `/forgot-password`, `/verify-otp`, `/reset-password`, `/registration-success`, `/logout`
- **Farmer:** `/farmers`, `/farmer/register`, `/farmer/dashboard`, `/farmer/add-produce`, `/farmer/listings`, `/farmer/orders`, `/farmer/earnings`, `/market-prices`, `/produce/:id`
- **Seller:** `/seller/register`, `/seller/dashboard`, `/seller/add-product`, `/seller/inventory`, `/seller/orders`, `/seller/analytics`
- **Delivery:** `/delivery/dashboard`
- **Admin:** `/admin`, `/admin/users`, `/admin/verification`, `/admin/products`, `/admin/orders`, `/admin/complaints`, `/admin/payments`, `/admin/reports`
- **Discovery & info:** `/local-stores`, `/local-services`, `/travel`, `/travel/transport`, `/travel/hotels`, `/temples`, `/darshan`, `/darshan/:id`, `/help`, `/about`, `/app`, `/privacy`, `/terms`

## Repository structure

```text
public/assets/        logos and product/category media
src/
  components/         common, layout, navigation, products, forms, dashboard, charts, travel
  context/            Auth, Shop (cart, wishlist, location), Toast
  data/               demo fixtures (used only when VITE_USE_MOCK=true)
  hooks/              useQuery, useForm, useStored, usePageTitle
  pages/              module-grouped route pages
  routes/             route table and role-based guards
  services/           API client and domain services
  utils/              formatting, validation, pricing, roles, stats
server/
  src/
    config/           environment and MongoDB connection
    controllers/      Express route handlers
    middleware/       auth, RBAC, upload, error handling
    models/           Mongoose schemas (users, products, orders, reviews, coupons, complaints, community, rewards, etc.)
    routes/           `/api/v1/*` route modules
    seeds/            idempotent seed and verification scripts
    services/         business logic layer
    utils/            helpers
  tests/              Node test suites
docs/MONGODB_INTEGRATION.md
```

## Features currently simulated / pending external providers

| Area | Current status | Required for live production |
| --- | --- | --- |
| Payments & webhooks | `PAYMENT_PROVIDER=demo` (no real money charged; UI labels demo payments clearly) | Live Razorpay keys + webhook verification |
| Email / SMS / WhatsApp OTP | Demo/placeholder driver | SMTP/Resend, SMS/WhatsApp provider credentials |
| File uploads | Local disk (`STORAGE_DRIVER=local`, non-persistent on ephemeral hosts) | Cloudinary or S3 object storage |
| Crop identification | Colour heuristic in `src/services/cropService.js` (not AI) | Vision API adapter |
| Market prices | Sample series behind `marketService` | AGMARKNET / e-NAM adapter |
| Travel & darshan | Sample lists, enquiries, external links | Partner APIs / authorized feeds |

## Deployment notes

- Frontend SPA fallback is configured via `vercel.json` and `public/_redirects`.
- Backend deployment config is in `render.yaml` (`rootDir: shopa2z/server`, health check `/api/v1/health/ready`).
- Existing production/staging deployments remain isolated from development branches; do not deploy or modify live credentials without explicit review and approval.

See [docs/MONGODB_INTEGRATION.md](docs/MONGODB_INTEGRATION.md) and [CREDITS.md](CREDITS.md).
