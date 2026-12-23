# ShopEZ Backend API (`shopa2z/server`)

Express + Mongoose backend foundation for the ShopEZ / ShopA2Z platform.

## Setup

1. Install dependencies (inside `shopa2z/server/`):
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your MongoDB Atlas connection string:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/shopez?retryWrites=true&w=majority
   CLIENT_URL=http://localhost:5173
   ```
   > Never commit `.env` or real credentials. If your Vite dev server runs on another port (e.g. `5174`), pass comma-separated origins: `CLIENT_URL=http://localhost:5173,http://localhost:5174`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start with Node's built-in `--watch` auto-reload |
| `npm start` | Start in production mode |

## Endpoints

- `GET /api/v1/health` — Returns service status, timestamp, environment, and live MongoDB connection state.

## Structure

```
server/
├── src/
│   ├── config/          # environment.js, database.js
│   ├── controllers/     # Route handlers (upcoming phases)
│   ├── middleware/      # errorHandler, notFound, requestLogger
│   ├── models/          # Mongoose schemas (upcoming phases)
│   ├── routes/          # index.js (/api/v1), health.routes.js
│   ├── services/        # Business logic (upcoming phases)
│   ├── utils/           # ApiError, asyncHandler
│   ├── app.js           # Express app & middleware pipeline
│   └── server.js        # Entry point, DB connect & graceful shutdown
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Notes

- Uses `API` prefix `/api/v1`. When connecting the frontend in a later phase, set `VITE_API_BASE_URL=http://localhost:5000/api/v1` in `shopa2z/.env.local`.
- If `MONGODB_URI` is not set, the server still boots and honestly reports `database.connected: false` in `/api/v1/health`.
- Existing frontend files and dependencies under `shopa2z/` are untouched.
