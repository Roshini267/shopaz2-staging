# Connecting a backend and MongoDB Atlas

The browser must never talk to MongoDB directly. Build an Express API that owns the database, then point this front end at it.

```
React UI  ->  src/services/*  ->  Express API  ->  Mongoose  ->  MongoDB Atlas
```

## Switch over

1. Build the API below in a separate `server/` project.
2. Keep `MONGODB_URI`, session secrets and gateway keys in the server's `.env` only.
3. In this project, create `.env.local`:

   ```
   VITE_USE_MOCK=false
   VITE_API_BASE_URL=http://localhost:5000/api
   ```
4. Restart `npm run dev`.

Every service function already contains its endpoint: `call(mockFunction, path, options)`. With mock mode off, `call` sends the HTTP request instead. Pages, forms and dashboards need no edits, with these exceptions:

- `useQuery` refreshes on local database events. With an API, call `reload()` after a change, or replace the hook with TanStack Query and keep the same `{ data, loading, error, reload }` shape.
- `ShopContext` loads the whole catalogue. Once you have many products, move filtering, sorting and paging in `ProductBrowser` to the server.
- Photos are sent as data URLs. Upload them to object storage and save the URL.
- `AuthContext` calls `GET /auth/me` on load. Allow your site's origin in CORS with `credentials: true`.
- Remove the demo account panel in `LoginPage` (it already hides when mock mode is off).

## Endpoints

IDs are strings. In Mongoose, return `id` instead of `_id`. Errors return a 4xx or 5xx status with `{ "message": "..." }`, which the UI shows to the user.

| Resource | Endpoints |
| --- | --- |
| Auth | `POST /auth/login`, `/auth/register`, `/auth/logout`, `/auth/otp`, `/auth/otp/verify`, `/auth/reset-password`; `GET /auth/me` |
| Users | `GET /users?role=&status=`, `GET /users/:id`, `PATCH /users/:id` |
| Products and produce | `GET /products?status=&sellerId=&category=`, `GET /products/:id`, `POST`, `PATCH`, `DELETE`; `GET` and `POST /products/:id/reviews` |
| Orders | `GET /orders?customerId=&sellerId=&deliveryPartnerId=`, `GET /orders/:id`, `POST /orders`, `PATCH /orders/:id`, `PATCH /orders/:id/status` |
| Settlements | `GET /settlements?payeeId=`, `PATCH /settlements/:id` |
| Applications | `GET /applications`, `POST /applications`, `POST /applications/:id/decision` |
| Complaints | `GET`, `POST /complaints`; `POST /complaints/:id/remarks` |
| Returns | `GET`, `POST /returns`; `PATCH /returns/:id/status` |
| Campaigns | `GET /campaigns`; `POST /campaigns/:id/join`, `/leave` |
| Rewards, coupons | `GET /rewards?userId=`, `POST /rewards/redeem`, `GET /coupons` |
| Notifications | `GET /notifications?userId=`, `PATCH /notifications/:id`, `POST /notifications/read` |
| Enquiries | `GET`, `POST /enquiries`; `PATCH /enquiries/:id` |
| Market | `GET /market/commodities`, `/market/prices?market=`, `/market/prices/:id?market=&days=`, `/market/compare/:id` |

## Collections

Seed rows in `src/data` show the exact shapes. Suggested types and indexes:

| Collection | Main fields | Indexes |
| --- | --- | --- |
| users | name, email, phone, passwordHash, role, status, joined, addresses[], prefs{}, business, village, district, state | unique email, unique phone, role |
| products | kind (product or produce), name, category, brand, price, mrp, stock, unit, image, images[], specs{}, variety, grade, location, sellerId, sellerName, status, rating, reviews | sellerId, category + status, text on name and brand |
| orders | groupId, customerId, sellerId, items[] (price snapshot), subtotal, delivery, discount, total, payment{method,status,ref}, address{}, status, history[], deliveryPartnerId | customerId + date, sellerId + status, deliveryPartnerId + status |
| settlements | orderId, payeeId, payeeRole, gross, fee, amount, status, date | unique orderId, payeeId |
| applications | type, userId, name, business, details{}, document, status, remarks | status, userId |
| complaints | type, orderId, customerId, against, subject, details, images[], status, remarks[] | status, customerId |
| returns | orderId, productId, customerId, sellerId, amount, reason, images[], status, history[] | customerId, status |
| campaigns | productId, price, groupPrice, target, joinedQty, participants, endsAt, status, members[] | status + endsAt |
| rewards | userId, label, points, date | userId + date |
| coupons | id (code), type, value, cap, minimum, ownerId, used | unique code |
| notifications | userId, title, body, to, read, date | userId + read |
| enquiries, reviews | see `src/services` and `src/data/products.js` | productId for reviews |

Example:

```js
const orderSchema = new Schema({
  customerId: { type: Types.ObjectId, ref: 'User', required: true, index: true },
  sellerId: { type: Types.ObjectId, ref: 'User', required: true },
  items: [{ productId: Types.ObjectId, name: String, image: String, price: Number, mrp: Number, unit: String, kind: String, qty: { type: Number, min: 1 } }],
  subtotal: Number, delivery: Number, discount: Number, total: Number,
  payment: { method: String, status: String, ref: String },
  status: { type: String, enum: ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled'], default: 'Placed' },
  history: [{ status: String, at: Date }],
}, { timestamps: true })
```

## Rules the server must enforce

The mock services contain the business rules. Copy them to the server, because anything in a browser can be changed by the user:

- **Work out prices, discounts, delivery and totals on the server.** Never trust amounts from the client (`orderService.place`, `utils/pricing.js`).
- Reserve stock and create orders in one MongoDB transaction.
- Take `userId` and role from the session, not from the request. Check ownership on every order, return, address and listing.
- Only allow valid status steps, and only by the right role (`orderService.setStatus`).
- Create settlements and points when an order is delivered, once per order.
- Hash passwords with argon2 or bcrypt. Limit login and OTP attempts.
- Mark a payment as paid only after the gateway's signed webhook is verified.
