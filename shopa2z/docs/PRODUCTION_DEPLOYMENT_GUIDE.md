# ShopA2Z / ShopEZ — Production Deployment Guide

> **Status:** Preparation & audit guide only. **Do not** deploy publicly or activate live payments, email, SMS, or WhatsApp providers without explicit approval.
> Never commit `.env`, `.env.local`, database credentials, JWT secrets, or API keys.

---

## 1. System Architecture

| Layer | Technology | Repository Path |
| --- | --- | --- |
| **Frontend SPA** | React 19, Vite 8, React Router 7, Tailwind CSS 4, Axios | `shopa2z/` |
| **Backend API** | Node.js (`>=20.19`), Express 4, Mongoose 9, JWT, bcryptjs, Multer | `shopa2z/server/` |
| **Database** | MongoDB Atlas (`shopez` database) | External Atlas cluster |
| **Roles Supported** | `CUSTOMER`, `FARMER`, `SELLER`, `DELIVERY_PARTNER`, `ADMIN`, `SUPER_ADMIN` | Shared RBAC middleware |

```text
Browser (HTTPS)
   │
   ├──► Vercel Static Hosting (shopa2z/dist)
   │       SPA routes rewritten to /index.html
   │       /assets/* cached immutable (1 year)
   │
   └──► Render Web Service (shopa2z/server)
           REST API prefix: /api/v1
           httpOnly JWT + refresh cookies + X-CSRF-Token
           │
           └──► MongoDB Atlas (TLS, least-privilege readWrite user)
```

---

## 2. Hosting Architecture (Existing Configuration)

- **Frontend Host:** **Vercel** — configured via [vercel.json](../vercel.json).
- **Backend Host:** **Render** — configured via repository-root [render.yaml](../../render.yaml) (canonical blueprint).
  - *Duplicate file note:* `shopa2z/render.yaml` also exists with `rootDir: server` (for deployments scoped to `shopa2z/` as root). Use the **repo-root `render.yaml`** when connecting the full repository to Render, and remove or consolidate the duplicate only when approved.
- **Database:** **MongoDB Atlas** (`shopez`).

---

## 3. Build & Startup Commands

| Target | Root Directory | Install | Build | Start |
| --- | --- | --- | --- | --- |
| **Frontend (Vercel)** | `shopa2z` | `npm ci` | `npm run build` | Static output: `dist` |
| **Backend (Render)** | `shopa2z/server` | `npm ci --omit=dev` | `npm ci --omit=dev` | `npm start` (`node src/server.js`) |

**Node.js compatibility:** Both `package.json` files specify `"engines": { "node": ">=20.19" }`. Local audit ran on Node `v26.15.0` / npm `11.21.3`.

---

## 4. Frontend Deployment Instructions (Vercel)

1. Import the private GitHub repository (`main` branch).
2. Set **Root Directory** to `shopa2z`.
3. Confirm Framework Preset is **Vite**, Build Command is `npm run build`, and Output Directory is `dist`.
4. Confirm [vercel.json](../vercel.json) is applied:
   - SPA fallback: `/(.*) -> /index.html`
   - Security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`
   - Static asset caching: `/assets/(.*)` → `public, max-age=31536000, immutable`
   - Source maps disabled (`build.sourcemap: false` in `vite.config.js`).
5. Configure frontend environment variables in Vercel (see Section 7). **Do not** copy `shopa2z/.env.local` (it is gitignored and holds local `http://localhost:5000/api/v1`).
6. Deploy only after explicit approval, then verify zero `localhost` URLs appear in the built bundle and no console/CORS errors occur.

---

## 5. Backend Deployment Instructions (Render)

1. Create a Web Service from the repository root using [render.yaml](../../render.yaml) (or configure manually with **Root Directory** = `shopa2z/server`).
2. **Build Command:** `npm ci --omit=dev`
3. **Start Command:** `npm start`
4. **PORT / HOST:** Render injects `PORT` automatically. `src/server.js` binds to `process.env.HOST || '0.0.0.0'` and `env.port`.
5. **Health Check Path:** `/api/v1/health/ready`
   - Returns `200 OK` only when MongoDB `readyState === 1`.
   - Returns `503 Service Unavailable` when MongoDB is disconnected.
6. **Liveness Probe:** `GET /api/v1/health` returns `200 OK` with non-secret service, DB connection state, payment mode, and storage driver status.
7. **Secrets:** Supply `MONGODB_URI` and `CLIENT_URL` in Render's encrypted environment settings. Let Render generate `JWT_ACCESS_SECRET` once (or provide a CSPRNG 48-byte hex value) and never commit it.
8. **Storage note:** Render `plan: free` has an **ephemeral filesystem**. Uploaded files written under `STORAGE_DRIVER=local` do not persist across restarts/redeploys. Switch to Cloudinary or S3 before accepting user-uploaded media in production.
9. **Instance tier note:** Render free tier sleeps after inactivity and has cold starts. Upgrade to a paid always-on instance before public traffic.

---

## 6. MongoDB Atlas Configuration

1. **Cluster Tier:** M0 Free works for dev/demo only. Upgrade to **M10+** before production for automated continuous backups, point-in-time recovery, and SLA.
2. **Dedicated App User:** Use a least-privilege MongoDB user (e.g., `shopez_app`) granted only `readWrite` on the target database (`shopez`). Never use Org Owner / `atlasAdmin`.
3. **Network Access:** Restrict IP Access List to the backend host's static outbound IPs (or PrivateLink/VPC peering in M10+). **Do not** leave `0.0.0.0/0` open in production.
   - *Current staging blocker:* Local dev IP must be whitelisted in Atlas Network Access when verifying live connectivity via `npm --prefix shopa2z/server run verify:db`.
4. **Connection Pooling:** Configured in `src/config/environment.js` & `src/config/database.js`:
   - `maxPoolSize: 20` (override via `MONGO_MAX_POOL_SIZE`)
   - `minPoolSize: 2` (override via `MONGO_MIN_POOL_SIZE`)
   - `maxIdleTimeMS: 30000`
   - `serverSelectionTimeoutMS: 5000`, `connectTimeoutMS: 10000`, `socketTimeoutMS: 45000`
5. **Indexes:** Core unique/compound indexes are defined in Mongoose models. Optional Phase 12.5 read-sort index proposals (`Product` popularity/price compounds, `ProductVariant` `{product, isActive}`, `Notification` `{user, isRead, createdAt}`) should be reviewed and approved separately before applying to Atlas.
6. **Backup & Recovery:**
   - Enable scheduled cloud snapshots (M10+) with retention policy matching RPO/RTO goals.
   - For M0/staging, run periodic encrypted `mongodump` exports to off-site storage.
   - Test restores into a **separate temporary database** (e.g., `shopez_restore_test`), verify document counts and indexes, and never restore directly over production without validation.

---

## 7. Environment Variable Reference

Templates live in `shopa2z/.env.example`, `shopa2z/.env.production.example`, `shopa2z/server/.env.example`, and `shopa2z/server/.env.production.example` (placeholders only).

### Frontend (Vercel — browser-exposed `VITE_*` only)

| Variable | Production Value | Notes |
| --- | --- | --- |
| `VITE_USE_MOCK` | `false` | Disables mock data layer |
| `VITE_API_BASE_URL` | `https://<api-domain>/api/v1` | Must use HTTPS; no trailing slash |
| `VITE_GOOGLE_CLIENT_ID` | *(optional)* | Public client ID only |
| `VITE_RAZORPAY_KEY_ID` | *(blank in demo)* | Public key ID only — never the secret |
| `VITE_MAPS_PUBLIC_KEY` | *(optional)* | Public key only |

> **Never** put `MONGODB_URI`, `JWT_ACCESS_SECRET`, or any private API key in a `VITE_*` variable.

### Backend (Render — encrypted server secrets)

| Variable | Required in Prod | Default / Recommended | Notes |
| --- | :---: | --- | --- |
| `NODE_ENV` | Yes | `production` | Enables `trust proxy`, strict rate limits, hides 500 stack traces |
| `PORT` | Platform | Injected by Render | Server binds `0.0.0.0:PORT` |
| `MONGODB_URI` | Yes | *(secret)* | Atlas SRV connection string (`shopez` DB) |
| `CLIENT_URL` | Yes | `https://<frontend-domain>` | Comma-separated exact HTTPS origins; no wildcards |
| `JWT_ACCESS_SECRET` | Yes | 48-byte CSPRNG hex | Server refuses to start in prod if missing |
| `JWT_ACCESS_EXPIRES_IN` | Yes | `15m` | Access token lifetime |
| `REFRESH_TOKEN_TTL_DAYS` | Yes | `7` | Rotating refresh token TTL |
| `RESET_TOKEN_TTL_MINUTES` | Yes | `30` | Password reset token TTL |
| `BCRYPT_ROUNDS` | Yes | `12` | Password hash cost factor |
| `COOKIE_SECURE` | Yes | `true` | Mandatory over HTTPS and with `SameSite=none` |
| `COOKIE_SAMESITE` | Yes | `none` (cross-origin) / `lax` (same-site parent domain) | Prod fails closed if `none` with `COOKIE_SECURE=false` |
| `COOKIE_DOMAIN` | Optional | *(blank)* | Set `.example.com` only for same parent-domain subdomains |
| `MONGO_MAX_POOL_SIZE` | Optional | `20` | Mongoose pool upper bound |
| `MONGO_MIN_POOL_SIZE` | Optional | `2` | Mongoose pool warm floor |
| `PAYMENT_PROVIDER` | Yes | `demo` | Keep `demo` until Razorpay credentials & webhook approved |
| `RAZORPAY_KEY_ID` / `_SECRET` / `_WEBHOOK_SECRET` | Only for live | *(blank)* | Required only when `PAYMENT_PROVIDER=razorpay` |
| `EMAIL_PROVIDER` | Optional | `none` | Enable `smtp`/`resend` only after provider approval |
| `SMS_PROVIDER` / `WHATSAPP_PROVIDER` | Optional | `none` | Disabled until OTP provider approved |
| `STORAGE_DRIVER` | Yes | `local` (dev) / `cloudinary` or `s3` (prod) | Cloud driver requires SDK adapter + credentials |

Generate a production JWT secret locally without storing it in Git:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 8. CORS, Domain, DNS & HTTPS Requirements

- **CORS:** `CLIENT_URL` must list every exact HTTPS frontend origin separated by commas, **without trailing slashes** and **without `*`** (credentials are enabled). Non-listed browser origins receive `403`.
- **Cross-Origin Auth Cookies:**
  - Separate domains (e.g., `*.vercel.app` + `*.onrender.com`): `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, `COOKIE_DOMAIN` blank. The frontend handles cross-origin CSRF via in-memory token caching from `/api/v1/auth/csrf`.
  - Custom parent domain (e.g., `shop.example.com` + `api.example.com`): prefer `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax`, optional `COOKIE_DOMAIN=.example.com`.
- **HTTPS:** Required on both frontend and backend so `Secure` httpOnly cookies transmit reliably. Redirect HTTP → HTTPS at host/edge (Vercel and Render enforce TLS automatically).
- **Custom Domain DNS (once domain is approved):**

| Record | Host | Target | Provider |
| --- | --- | --- | --- |
| `A` or `ALIAS` | `@` | Vercel apex IP / alias shown in dashboard | Vercel |
| `CNAME` | `www` | `cname.vercel-dns.com` | Vercel |
| `CNAME` | `api` | `<your-render-service>.onrender.com` | Render |

---

## 9. Health Checks & Graceful Shutdown

- **Liveness:** `GET /api/v1/health` → `200 OK` (service metadata, DB status, integration modes).
- **Readiness:** `GET /api/v1/health/ready` → `200 OK` when connected, `503 Service Unavailable` when disconnected.
- **Shutdown:** `SIGTERM` / `SIGINT` stop accepting new connections, close HTTP server, close MongoDB connection, and force-exit after `10s` if hung.
- **Error Handling:** `NODE_ENV=production` masks `5xx` error messages and suppresses stack traces in HTTP responses.

---

## 10. External Integrations Status (Pre-Launch)

| Integration | Current Mode | Required Before Live Activation |
| --- | --- | --- |
| Payments & Refunds | `PAYMENT_PROVIDER=demo` (`DEMO_PAID`, `DEMO_REFUND`) | Razorpay account, `RAZORPAY_*` keys, SDK install, raw-body webhook route + signature test |
| Email (reset / alerts) | `EMAIL_PROVIDER=none` | Verified sender domain, SMTP or Resend credentials, SPF/DKIM/DMARC DNS records |
| SMS / WhatsApp OTP | `SMS_PROVIDER=none`, `WHATSAPP_PROVIDER=none` | Approved provider credentials, DLT templates (India SMS if applicable) |
| Media Uploads | `STORAGE_DRIVER=local` (ephemeral on Render free) | Cloudinary or S3/R2 bucket, IAM credentials, SDK adapter in `src/services/storage.service.js` |

Existing 75 catalog product images are static assets bundled under `shopa2z/public/assets/images/` and are served reliably by Vercel CDN.

---

## 11. Deployment Verification Checklist

1. [ ] Atlas IP Access List updated (host static outbound IPs) and `npm run verify:db` succeeds.
2. [ ] All backend environment variables set in Render (`NODE_ENV=production`, strong `JWT_ACCESS_SECRET`, exact `CLIENT_URL`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, `PAYMENT_PROVIDER=demo`).
3. [ ] All frontend environment variables set in Vercel (`VITE_USE_MOCK=false`, HTTPS `VITE_API_BASE_URL`).
4. [ ] `GET https://<api>/api/v1/health` returns `200 OK` with `database.connected: true`.
5. [ ] `GET https://<api>/api/v1/health/ready` returns `200 OK` with `status: "ready"`.
6. [ ] Frontend loads cleanly over HTTPS with zero console errors, zero `localhost` requests, and valid product images.
7. [ ] Auth smoke test: register → login → refresh → logout → protected route check (`401`/`403`) over HTTPS.
8. [ ] RBAC smoke test: customer/seller/delivery/admin isolation verified.
9. [ ] Demo checkout flow verified end-to-end (`PAYMENT_PROVIDER=demo`).
10. [ ] Confirm `dist/` contains zero `.map` files and zero secret strings.

---

## 12. Rollback Procedure

1. **Frontend (Vercel):** Open **Deployments → previous green build → Instant Rollback** (takes seconds, zero rebuild).
2. **Backend (Render):** Open **Events / Deploys → previous green deploy → Rollback** (or redeploy the prior tagged Git commit), then confirm `GET /api/v1/health/ready` returns `200`.
3. **Database:** Keep schema changes backward-compatible. If a destructive data issue ever occurs, pause writes, restore the latest Atlas snapshot into a **new** database, verify document counts/indexes, and switch `MONGODB_URI` only after verification.
4. **Incident Note:** Never reset/drop production collections or commit emergency secret workarounds to Git.
