# PixelMart Server

API for the PixelMart multi-vendor digital products marketplace.

## Purpose

PixelMart Server is the Express + MongoDB backend for the PixelMart marketplace. It exposes REST endpoints for authentication-aware marketplace flows such as browsing products, seller applications, product management and moderation, checkout and order fulfillment, downloads, reviews, dashboards, AI recommendations, and contact messages. It integrates with Better Auth (JWT/JWKS verification), Stripe, Supabase Storage, and Gemini.

## Live URL

- Server (live): https://pixelmart-shope-server.vercel.app
- Client repository: https://github.com/abdullah-al-shahed/PixelMart
- Client (live): https://pixelmart-shope.vercel.app

## Key Features

- **Authentication and roles:** Bearer JWT verification against Better Auth JWKS; role-based access for `buyer`, `seller`, and `admin`; blocked-account checks on protected requests.
- **Users:** Authenticated user profile endpoint (`/users/me`) that returns the current user record from MongoDB.
- **Seller applications:** Buyers can submit a seller application; users can view their own application; admins can list and approve/reject applications (approval promotes the user to seller and stores a seller profile).
- **Products (public):** Public product listing with search/filter/sort/pagination, featured products, trending products, and approved product detail.
- **Products (seller):** Sellers can create products (with category validation and file size lookup from Supabase), list/view their own products, edit products, and archive products.
- **Product moderation (admin):** Admins can list products by status, approve/reject products (with rejection reason), and permanently delete a product (including stored image/file cleanup in Supabase).
- **Supabase signed uploads:** Authenticated upload signing for image uploads (all authenticated roles) and product file uploads (seller-only), with file type/size validation and public image URL generation.
- **Supabase signed downloads:** Buyers can request a short-lived signed download URL for a purchased product file after paid-order ownership checks.
- **Stripe checkout and webhook:** Buyers can create a Stripe Checkout session for cart items; server verifies checkout on return; Stripe webhook verifies signatures and processes checkout/payment events.
- **Orders:** Buyer order history and order detail endpoints; order detail includes associated payment summary.
- **Reviews:** Public latest reviews and product review listing; buyers can check review eligibility, create/update/delete their own reviews; product rating/count are recalculated.
- **Buyer dashboard stats:** Buyer stats (orders/spent/products/reviews), monthly spend summary, recent purchases, and buyer review list.
- **Seller dashboard:** Seller sales stats, monthly net chart data, top products, sales list, seller review list, and seller highlights.
- **Admin dashboard/management:** Admin user listing/detail/update, order listing/detail, payment listing, dashboard stats/charts, and review moderation (list/remove/restore).
- **AI recommendation (Gemini):** Product recommendation endpoint that sends a catalog prompt to Gemini and returns matched approved products with reasons (rate-limited).

## Tech Stack

### Runtime / Platform
- Node.js (engine: `22.x`)
- TypeScript (CommonJS build output)

### npm Packages (from `package.json`)

**Dependencies**
| Package | Purpose |
|---|---|
| `@google/genai` | Declared Gemini SDK dependency (present in `package.json`; AI recommendation service currently calls Gemini via `fetch`). |
| `@supabase/supabase-js` | Supabase client for storage operations (signed uploads, public URLs, signed download URLs, file listing/deletion). |
| `@types/node` | Type definitions for Node.js APIs used by TypeScript code. |
| `cors` | Express CORS middleware for client origin/credentials configuration. |
| `dotenv` | Loads environment variables from a `.env` file at startup. |
| `express` | HTTP server/framework for API routes and middleware. |
| `jose` | Verifies Better Auth JWTs using remote JWKS. |
| `mongodb` | MongoDB driver for database access and aggregation pipelines. |
| `stripe` | Stripe SDK for checkout sessions, webhook signature verification, and session retrieval. |

**Dev Dependencies**
| Package | Purpose |
|---|---|
| `@types/cors` | TypeScript types for `cors`. |
| `@types/express` | TypeScript types for Express. |
| `tsx` | Runs TypeScript directly in development and scripts (`dev`, `seed:categories`). |
| `typescript` | TypeScript compiler (`tsc`) for building to `dist`. |

## Environment Variables

The server reads environment variables in `src/config/env.ts` (`dotenv` is loaded). Do not commit real secrets. Use a local `.env` file (for example, copy from a `.env.example` file you create locally) and set values in your deployment environment.

| Name | Required | Description |
|---|---|---|
| `NODE_ENV` | No | Node environment; defaults to `development` when not set. |
| `PORT` | No | Port for local server startup (`server.ts`); defaults to `5000`. |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `DB_NAME` | No | MongoDB database name; defaults to `pixelmart`. |
| `CLIENT_URL` | Yes | Allowed client origin for CORS and Stripe success/cancel redirect base URL. |
| `BETTER_AUTH_URL` | Yes | Better Auth base URL used to fetch JWKS and as JWT `issuer`/`audience` (trailing slash removed). |
| `SUPABASE_URL` | Yes | Supabase project URL (normalized in code to the base project URL). |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key used by server-side storage operations. |
| `STRIPE_SECRET_KEY` | Yes | Stripe secret key used by the Stripe SDK. |
| `STRIPE_WEBHOOK_SECRET` | No | Stripe webhook signing secret; webhook endpoint returns `503` if missing. |
| `GEMINI_API_KEY` | No | Gemini API key; AI recommendation endpoint returns `503` if missing. |
| `GEMINI_MODEL` | No | Gemini model name used by AI recommendation service; defaults to `gemini-helium`. |

## Getting Started

### Prerequisites
- Node.js `22.x` (per `package.json` engines)
- A MongoDB database
- A Better Auth app (client-side app) exposing JWKS
- Supabase project (storage buckets used by code: `product-images` and `product-files`)
- Stripe account (secret key; webhook secret for webhook verification)

### Install

```bash
npm install
```

### Create `.env`

Copy `.env.example` to `.env` and fill in the values. Never commit real secrets.

### Run in development

```bash
npm run dev
```

This runs `tsx watch src/server.ts`.

### Build

```bash
npm run build
```

This compiles TypeScript with `tsc` to `dist/`.

### Start (production build)

```bash
npm run start
```

This runs `node dist/server.js`.

### Other script

```bash
npm run seed:categories
```

Runs `tsx src/scripts/seedCategories.ts` (category seed script).

## Folder Structure

The codebase follows a module-based structure under `src/modules` (feature folders typically contain route/controller/service files; some modules also include model/indexes/query/config files).

```text
src/
  app.ts                    # Express app setup, CORS, JSON, Stripe webhook mount, routes, errors
  server.ts                 # Local server bootstrap + listen
  config/                   # env, db, bootstrap, stripe, supabase config
  middlewares/              # auth, error handling, not-found, rate limit
  modules/                  # feature modules (route/controller/service per feature)
    admin/
    ai/
    buyer/
    categories/
    contact/
    downloads/
    orders/
    payments/
    products/
    reviews/
    seller/
    sellerApplications/
    sellers/
    uploads/
    users/
  routes/
    index.ts                # /api/v1 route mounting
  scripts/                  # utility scripts (e.g. category seeding)
  types/                    # shared TypeScript types
  utils/                    # helpers (ApiError, async handler, validators, etc.)
```

## API Overview

Base paths:
- App root: `GET /` (returns a running message)
- API base: `/api/v1`
- Health check: `GET /api/v1/health`
- Stripe webhook (mounted directly in `app.ts`, not in `src/routes/index.ts`): `POST /api/v1/webhooks/stripe`

### Route Groups (mounted in `src/routes/index.ts`)

| Group (mount) | Access | Methods and paths (verified) |
|---|---|---|
| `/health` | Public | `GET /` |
| `/users` | Authenticated | `GET /me` |
| `/categories` | Public + Admin | `GET /`, `POST /` (admin), `PATCH /:id` (admin), `DELETE /:id` (admin) |
| `/products` | Public + Seller | `GET /`, `GET /featured`, `GET /trending`, `GET /mine` (seller), `GET /mine/:id` (seller), `POST /` (seller), `GET /:id`, `PATCH /:id` (seller), `DELETE /:id` (seller) |
| `/seller-applications` | Buyer/Auth/Admin | `POST /` (buyer), `GET /me` (authenticated), `GET /` (admin), `PATCH /:userId` (admin) |
| `/admin/products` | Admin | `GET /`, `PATCH /:id/status`, `DELETE /:id` |
| `/admin` | Admin | `GET /users`, `GET /users/:id`, `PATCH /users/:id`, `GET /orders`, `GET /orders/:id`, `GET /payments`, `GET /stats`, `GET /reviews`, `GET /charts`, `PATCH /reviews/:id/remove`, `PATCH /reviews/:id/restore` |
| `/uploads` | Authenticated | `POST /sign` (authenticated; file uploads additionally require seller role in service) |
| `/checkout` | Buyer | `POST /session`, `GET /verify` |
| `/orders` | Buyer | `GET /mine`, `GET /:id`, `GET /:id/payment` |
| `/downloads` | Buyer | `GET /:orderId/:productId` |
| `/reviews` | Public + Buyer | `GET /latest`, `GET /product/:productId`, `GET /status/:productId` (buyer), `POST /` (buyer), `PATCH /:id` (buyer), `DELETE /:id` (buyer) |
| `/buyer` | Buyer | `GET /stats`, `GET /reviews` |
| `/ai` | Public (rate-limited) | `POST /recommend` |
| `/contact` | Public (rate-limited) | `POST /` |
| `/seller` | Seller | `GET /stats`, `GET /sales`, `GET /reviews`, `GET /highlights` |

## Data Model

MongoDB collections used by the code (field-level schemas vary by module):

- `user`: User records (role/status/profile fields) read/updated by auth and marketplace flows; seller applications/profile data are stored on user documents.
- `categories`: Product categories (name, slug, description, active flag).
- `products`: Product listings (seller info, pricing, category, media/file key, status, rating/sales counters, timestamps).
- `orders`: Checkout/orders records (buyer, items snapshot, totals, payment/order status, Stripe session metadata, timestamps).
- `payments`: Payment records created/updated during Stripe fulfillment (transaction/session/order linkage, amount/currency/status/gateway details).
- `reviews`: Product reviews (product/buyer references, rating/comment, status, moderation/removal fields, timestamps).

Additional collections/notes:
- A separate `messages` collection stores contact form messages (`contact` service inserts `{ name, email, message, createdAt }`).
- Better Auth keeps its own `session`, `account`, and `jwks` collections (managed by Better Auth on the client/auth side; this server verifies JWTs via JWKS and reads users from MongoDB).

## How Better Auth Authentication is Verified by Express

This server verifies Better Auth-issued JWTs for protected API routes (implementation: `src/middlewares/auth.ts`).

- Better Auth runs in the Next.js client app at `/api/auth/*`, with its MongoDB adapter and the JWT plugin.
- The client obtains a JWT from `/api/auth/token` and sends it as `Authorization: Bearer <token>` to this Express API.
- Express verifies the token with the `jose` library against the public JWKS published at `<BETTER_AUTH_URL>/api/auth/jwks`, checking `issuer` and `audience` (both equal `BETTER_AUTH_URL` from env).
- Only the user id (the `sub` claim) is trusted from the token. The middleware validates that `sub` exists and is a valid MongoDB ObjectId, then loads the user from the `user` collection in MongoDB on every request. The role and status are read from MongoDB (`role` defaults to `buyer` if missing; `status` defaults to `active` if missing), so a changed role or a blocked account takes effect immediately.
- Responses/behavior in code:
  - `401` when the `Authorization` header is missing or does not start with `Bearer ` (`"Missing authorization token"`).
  - `401` when the token is expired (`"Token expired"`).
  - `401` when token verification fails for other reasons (`"Invalid token"`), including missing `sub` handling in the verification block.
  - `401` when `sub` is not a valid ObjectId (`"Invalid token"`).
  - `401` when the user record is not found (`"User not found"`).
  - `403` when the user is blocked (`"Your account has been blocked"`).
  - Role guards (`verifyAdmin` / `verifySeller` / `verifyBuyer`) return `401` if `req.user` is missing and `403` if the role does not match.

## Security Notes

Confirmed in code:

- **Role/status are not accepted from the client for auth decisions:** auth middleware reads role/status from MongoDB on each request; admin user updates only allow `role` and `status` fields and block self-changes.
- **Product file keys are not exposed in public/buyer product responses:** public product queries use projection `{ fileKey: 0 }`; seller/admin/private flows handle file keys separately.
- **Payments are created/verified by the backend:** checkout session creation validates cart/products/prices and creates orders server-side; `/checkout/verify` retrieves the Stripe session and fulfills/updates state server-side.
- **Stripe webhook signature check:** webhook handler requires `stripe-signature`, verifies with `stripe.webhooks.constructEvent(...)` and `STRIPE_WEBHOOK_SECRET`, and rejects invalid signatures.
- **Only approved products are public:** public product listing/detail/featured/trending queries filter on `status: "approved"`; public seller profile only returns approved products.
- **Rate limiting on AI and contact endpoints:** `/api/v1/ai/recommend` uses `rateLimit({ windowMs: 10 * 60 * 1000, max: 8 })`; `/api/v1/contact` uses `rateLimit({ windowMs: 10 * 60 * 1000, max: 5 })`.
- **Additional verified controls:** CORS origin is restricted to `CLIENT_URL`; blocked users are denied in auth middleware; download links require a paid order containing the product and use short-lived signed URLs; upload signing validates kind/type/size and restricts product file uploads to sellers.

## Challenges (Implementation Notes)

- **Server-side search/filter/sort (products):** Implemented in `src/modules/products/products.service.ts` (`listProducts`) with query parsing for `search`, `category`, `minPrice`, `maxPrice`, `rating`, `fileType`, and sort maps (`newest`, `price_asc`, `price_desc`, `popular`).
- **Pagination:** Implemented in product listing (`src/modules/products/products.service.ts`) and also in other list endpoints (e.g. orders, admin users/orders/payments/reviews, seller applications) using page/limit/skip + total/totalPages metadata.
- **Aggregation pipelines:** Used in multiple modules, including:
  - `src/modules/reviews/reviews.service.ts` (rating recalculation, latest reviews lookup/join)
  - `src/modules/admin/admin.service.ts` (admin charts/stats-like aggregations and review listing joins)
  - `src/modules/seller/seller.service.ts` (sales totals/monthly/top products aggregation)
  - `src/modules/buyer/buyer.service.ts` (buyer totals/monthly/review joins)
  - `src/modules/sellers/sellers.service.ts` (featured sellers aggregation)
- **MongoDB indexes (found in code):** Created during bootstrap (`src/config/bootstrap.ts`).
  - `products` (`src/modules/products/products.indexes.ts`): `{ status: 1, createdAt: -1 }`, `{ status: 1, finalPrice: 1 }`, `{ status: 1, totalSales: -1 }`, `{ status: 1, categorySlug: 1, finalPrice: 1 }`, `{ sellerId: 1, status: 1 }`
  - `orders` (`src/modules/orders/orders.indexes.ts`): `{ buyerId: 1, createdAt: -1 }`, `{ "items.sellerId": 1, paymentStatus: 1, createdAt: -1 }`, `{ stripeSessionId: 1 }` (unique, sparse)
  - `payments` (`src/modules/orders/orders.indexes.ts`): `{ transactionId: 1 }` (unique), `{ orderId: 1 }`
  - `reviews` (`src/modules/reviews/reviews.service.ts`): `{ productId: 1, buyerId: 1 }` (unique), `{ productId: 1, status: 1, createdAt: -1 }`
- **JWT middleware:** Implemented in `src/middlewares/auth.ts` (`verifyToken`) using `jose` remote JWKS verification, MongoDB user lookup on each request, blocked-user check, and role guards (`verifyAdmin`, `verifySeller`, `verifyBuyer`).

## Deployment Notes (Vercel)

- `src/app.ts` exports the Express app (`export = app`) for serverless-style usage.
- `src/config/bootstrap.ts` lazily initializes runtime dependencies on requests (`connectDB()` and index-ensuring functions) and caches the bootstrap promise; it resets on failure so the next request can retry.
- `src/app.ts` runs `bootstrap()` in middleware before handling requests and mounts the Stripe webhook with `express.raw({ type: "application/json" })` before `express.json()`.
- On Vercel, the Express app is detected from `src/app.ts`; `src/server.ts` is only used for local development.

## Admin Access

The admin dashboard is protected and its credentials are not published in this repository.

- **Course evaluators:** the admin credentials are provided in the project submission form.
- **Recruiters and other reviewers:** if you would like to explore the admin dashboard, please email **alshahed.dev@gmail.com** with the subject "PixelMart admin access" and I will share a demo login.

Buyer and seller features can be tried without admin access by registering a normal account on the live site.
