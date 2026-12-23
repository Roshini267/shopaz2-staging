# ShopEZ / ShopA2Z — Production Deployment & Operations Guide

> **Notice:** Do **not** deploy publicly or activate live payment/communication credentials without explicit approval.

## 1. Environment Templates

| Scope | Development Template | Production Template |
|---|---|---|
| Frontend (`shopa2z/`) | `.env.example` → `.env.local` | `.env.production.example` (set in host dashboard) |
| Backend (`shopa2z/server/`) | `.env.example` → `.env` | `.env.production.example` (set in host secrets manager) |

Never commit `.env`, `.env.local`, or real API keys. Anything prefixed `VITE_` is shipped to the browser.

## 2. MongoDB Atlas Production Readiness

1. **Cluster Tier:** M0 Free is suitable for dev/demo; upgrade to **M10+** for production SLA, automated continuous backups, and point-in-time recovery.
2. **Database User Least Privilege:** Keep a dedicated app user (e.g., `shopez_app`) scoped only to `readWrite` on the target database (`shopez`). Never use an Atlas Org Owner or `atlasAdmin` credential in the app.
3. **Network Access:** Restrict IP Access List to your backend host's outbound static IPs (or VPC peering / PrivateLink). Avoid `0.0.0.0/0` in production.
4. **Indexes:** Already defined in Mongoose schemas (unique `slug`, `sku`, `email`, `phone`, `user`, `tokenHash`, `filename`, `order`+`orderItem.variant`, `seller`+`idempotencyKey`, and compound query indexes).
5. **Backup & Recovery Procedure:**
   - Enable scheduled snapshots (M10+) or run scheduled `mongodump` exports to encrypted off-site storage.
   - Periodically test restoring a snapshot to a **separate staging database** (`shopez_restore_test`). Never restore directly over production without verifying first.
   - Verify connectivity safely before traffic cutover: `npm --prefix shopa2z/server run verify:db`.

## 3. Frontend Deployment (Vercel)

Config file: [vercel.json](../vercel.json) (includes SPA rewrite fallback, security headers, and immutable asset caching).

1. Connect the repository with **Root Directory** = `shopa2z`.
2. **Build Command:** `npm run build`
3. **Output Directory:** `dist`
4. Set environment variables from `.env.production.example`:
   - `VITE_USE_MOCK=false`
   - `VITE_API_BASE_URL=https://<your-api-domain>/api/v1`
5. Ensure backend `CLIENT_URL` contains the exact Vercel HTTPS origin (no trailing slash, no wildcard `*`).

## 4. Backend Deployment Options

### Option A – Render (recommended blueprint)
Blueprint template: [render.yaml](../render.yaml)
- Root directory: `shopa2z/server`
- Build command: `npm ci --omit=dev`
- Start command: `npm start`
- Readiness probe: `GET /api/v1/health/ready` (returns `200` when MongoDB is connected, `503` otherwise)
- Set `MONGODB_URI` and `CLIENT_URL` securely in Render Environment settings.

### Option B – Railway
- Root directory: `shopa2z/server`
- Build: `npm ci --omit=dev` | Start: `npm start`
- Healthcheck path: `/api/v1/health/ready`
- Mirror all keys from `.env.production.example`.

### Option C – VPS (PM2 + Nginx + HTTPS)
```bash
cd shopa2z/server
npm ci --omit=dev
NODE_ENV=production pm2 start src/server.js --name shopez-api
pm2 save
```
Proxy `/api/` and `/uploads/` via Nginx with TLS (Let's Encrypt/Certbot) and `X-Forwarded-For` / `X-Forwarded-Proto` headers enabled (`app.set('trust proxy', 1)` is already configured in production).

## 5. Cross-Origin Cookie Requirements

- **Same parent domain** (`shop.example.com` + `api.example.com`): `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax`, optional `COOKIE_DOMAIN=.example.com`.
- **Different domains** (`vercel.app` + `onrender.com`): `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none` (the server refuses to boot in production if `SameSite=none` without `Secure=true`).

## 6. Pending Third-Party Integrations (Currently Demo / Stubbed)

| Area | Current Status | Required Before Live Launch |
|---|---|---|
| **Payments & Refunds** | `PAYMENT_PROVIDER=demo` (`DEMO_PAID`, `DEMO_REFUND`, `isDemoPayout: true`). Razorpay signature helpers ready in `src/services/payment.service.js`. | Razorpay account, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, SDK install, and live webhook route verification. |
| **Email / SMS / WhatsApp** | Disabled (`EMAIL_PROVIDER=none`, `SMS_PROVIDER=none`, `WHATSAPP_PROVIDER=none`). Stub in `src/services/notification.service.js`. | SMTP/Resend credentials for password resets; SMS/WhatsApp provider for delivery OTPs. |
| **Media / File Storage** | `STORAGE_DRIVER=local` (ephemeral on Render/Railway). Existing 75 catalog images live in `shopa2z/public/assets/images/`. | Cloudinary or S3/R2 bucket credentials + SDK adapter swap in `src/services/storage.service.js` for user-uploaded images. |

## 7. Rollback Procedure

1. **Frontend (Vercel):** Promote the previous green deployment in **Deployments → Instant Rollback**.
2. **Backend (Render/Railway/PM2):** Redeploy the previous release commit/tag (or `git checkout <prev-tag> && pm2 restart shopez-api`), then verify `GET /api/v1/health/ready` returns `200`.
3. **Database:** Schema changes must stay backward-compatible. If a bad migration occurs, pause writes, restore from the latest Atlas snapshot into a new database, validate counts/indexes, and update `MONGODB_URI` only after verification. Never run destructive resets on production.
