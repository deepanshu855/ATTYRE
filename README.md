# ATTYRE

ATTYRE is a full-stack fashion ecommerce app. Sellers build a catalog of products with individually priced and stocked variants. Shoppers browse the collection, save favorites, and pay through Razorpay. A captured payment updates the order, inventory, and cart together in MongoDB.

| Project links | URL |
| --- | --- |
| Live storefront | _Add the live site URL here_ |
| Loom walkthrough | _Add the Loom video URL here_ |

[Features](#features) · [Tech stack](#tech-stack) · [Project structure](#project-structure) · [Run locally](#run-locally) · [Try a first purchase](#try-a-first-purchase) · [Build and test](#build-and-test) · [Deployment](#deployment)

## Features

| Area | What you can do |
| --- | --- |
| Storefront | Open **Shop Collection** to browse the full paginated catalog. Search products, sort by price, and explore related products from a detail page. |
| Product variants | Select attributes such as size or color and see the matching images, price, and stock. Sold-out variants display **Out of stock** and disable purchasing. |
| Accounts | Register as a buyer or seller, sign in with email and password, or continue with Google. New Google accounts start as buyers. |
| Wishlist | Buyers can save and remove products from catalog cards or product pages. Saved items persist across sessions, including items that sell out. |
| Cart and checkout | Buyers and sellers can add items, change quantities, remove items, and check out. Checkout collects delivery and contact details before opening Razorpay. |
| Orders | **My orders** shows the signed-in user's purchases, item and price snapshots, delivery details, and payment status. Users can recheck a pending payment. |
| Seller dashboard | Create product listings, upload images, manage variants and stock, and remove products or variants. The dashboard groups listings with variants as active and those without variants as drafts. Sellers can also use **Cart** and **My orders** to shop. |

**What happens after payment?** The API verifies the payment against the order. Once Razorpay reports a capture, the API deducts the purchased quantities from the matching variants, removes those quantities from the cart, and marks the order paid in one transaction. Repeated confirmations are safe. Items added during payment stay in the cart. If another shopper buys the last unit first, ATTYRE requests a full refund and shows the refund status in order history.

## Tech stack

| Technology | Role in ATTYRE |
| --- | --- |
| React 19, React Router, Vite | Render the storefront and seller pages, handle navigation, and run the frontend development server and production build. |
| Redux Toolkit, React Redux, RTK Query, Axios | Manage account, catalog, and cart state. RTK Query caches wishlist requests, while Axios calls the other REST endpoints. |
| Tailwind CSS, Framer Motion, Lucide React, React Toastify | Style responsive layouts, animate interactions, render icons, and display themed notifications. |
| Node.js, Express 5, express-validator | Serve the REST API, validate input, and route requests to controllers. |
| MongoDB, Mongoose | Store users, wishlists, products, variants, carts, and orders. Transactions keep inventory and paid orders consistent. |
| bcrypt, JSON Web Token, cookie-parser, Passport | Hash passwords, authenticate requests using a JWT cookie, and support Google OAuth sign-in. |
| React Dropzone, Multer, ImageKit | Select images in the seller UI, receive multipart uploads in Express, and host product and variant images. |
| Razorpay, react-razorpay | Create payment orders on the server, open checkout in the browser, verify payments, and handle refunds. |
| Node.js test runner, Oxlint | Run backend integration tests and check frontend code. |

## Project structure

```text
frontend/
  public/                 Storefront and seller imagery
  src/
    main.jsx              React entry point, Redux provider, notifications
    app/                  Router, shared layout, Redux store, global styles
    features/
      auth/               Registration, sign-in, account state, route guards
      products/           Catalog, search, product details, seller dashboard
      cart/               Cart page, quantity controls, API calls, state
      orders/             Delivery form, Razorpay checkout, order history
      wishlist/           Saved products, wishlist buttons, cached API calls
      shared/             Navigation, footer, shared notifications
  vite.config.js          Frontend build and local /api proxy
backend/
  server.js               Starts Express and connects to MongoDB
  src/
    app.js                Middleware, Google OAuth, API routes, payment webhook
    config/               Environment validation and database connection
    routes/               Auth, products, cart, orders, wishlist endpoints
    controllers/          Request handling and responses
    services/             Payments, order fulfillment, image storage
    dao/                  Cart and product data access
    models/               Mongoose schemas and models
    middlewares/          Authentication, uploads, error handling
    validators/           Request validation for auth, products, cart, checkout
  test/                   Order and wishlist integration tests and fixtures
```

## Run locally

### 1. Clone and install

Use Node.js 22.14 or newer in the 22.x series and npm. The frontend and backend each have their own lockfile. Run these commands from a terminal.

```sh
git clone https://github.com/deepanshu855/Snitch.git attyre
cd attyre
npm ci --prefix backend
npm ci --prefix frontend
```

### 2. Prepare MongoDB

Use a MongoDB Atlas cluster or a local replica set. Checkout uses multi-document transactions. For Atlas, create a database user, allow your development IP to connect, and copy the application connection string. Set the database name to `attyre` in that string.

For a **local single-node replica set**, install MongoDB Community Server and `mongosh`. From a directory where you want to keep local data, run the following once to create the folder, then start MongoDB in its own terminal. This example uses port `27018`.

```sh
mkdir attyre-db
mongod --dbpath ./attyre-db --replSet rs0 --bind_ip localhost --port 27018
```

In another terminal, initialize the replica set once. On later runs, start `mongod` with the same data directory and options.

```sh
mongosh "mongodb://localhost:27018/admin" --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27018"}]})'
```

### 3. Configure the backend

Create `backend/.env` and replace the example values below. Use your Atlas URI in place of the local URI if applicable. The backend checks all eight connection and credential variables at startup. The frontend receives the public Razorpay key from the checkout API.

```dotenv
MONGO_URI=mongodb://localhost:27018/attyre?replicaSet=rs0
JWT_SECRET=replace_with_a_random_secret
GOOGLE_CLIENT_ID=your_google_web_client_id
GOOGLE_CLIENT_SECRET=your_google_web_client_secret
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
RAZORPAY_KEY_ID=your_razorpay_test_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_key_secret

# Optional for local development
NODE_ENV=development
# RAZORPAY_WEBHOOK_SECRET=your_webhook_signing_secret
```

- **JWT** — Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
- **Google OAuth** — Create a Web application OAuth client. Register `http://localhost:3000/api/auth/google/callback` as its authorized redirect URI. After sign-in, the API sends the browser to `http://localhost:5173/`.
- **ImageKit** — Use the public and private keys from your ImageKit account. Seller image uploads go to the `ATTYRE` folder.
- **Razorpay** — Use a matching **Test Mode** key ID and secret. To receive payment confirmation even when the browser closes, configure a `payment.captured` webhook pointing to `https://YOUR-PUBLIC-HOST/api/orders/webhook` and set the same signing secret in `RAZORPAY_WEBHOOK_SECRET`. Local webhook delivery needs a publicly reachable HTTPS endpoint.

### 4. Start the API and storefront

Open two terminals at the repository root. In the first, start the API from the backend directory so it reads `backend/.env`.

```sh
cd backend
node server.js
```

In the second, start Vite.

```sh
cd frontend
npm run dev -- --port 5173 --strictPort
```

Open [the local storefront](http://localhost:5173). Vite forwards `/api` requests to Express on port `3000`. To check the connection, open [the catalog API through the storefront](http://localhost:5173/api/products). A fresh database returns an empty product list.

## Try a first purchase

1. Open **Register**, select **Register as Seller**, and create an account.
2. From the seller navigation, choose **Create**, enter a title, description, and price in INR, and upload a product image. Open the new listing in the dashboard and add a variant with an image, an attribute such as `Size = M`, and a stock quantity of `1`.
3. Visit the homepage and choose **Shop Collection**. Open the product, select the variant, and add it to your cart. Use the seller account to buy, or register a buyer account to try the wishlist as well.
4. Open **Cart**, proceed to checkout, enter delivery and contact details, and complete a Razorpay test payment.
5. Open **My orders** to see the paid order. The purchased item leaves the cart, and the variant now shows **Out of stock**.

## Build and test

Run the following from the repository root.

| Command | Purpose |
| --- | --- |
| `npm run lint --prefix frontend` | Run Oxlint on the frontend. |
| `npm run build --prefix frontend` | Build the storefront into `frontend/dist/`. |
| `npm run preview --prefix frontend` | Preview the built frontend locally. Keep the API running for shopping features. |
| `npm test --prefix backend` | Run integration tests against temporary local MongoDB replica sets with simulated payments. |

The tests start their own `mongod` processes and supply their own credentials. Install the MongoDB server binary locally even if you use Atlas for development. Put `mongod` on your `PATH`, or set `TEST_MONGOD_BINARY` to its full executable path. They exercise Google sign-in with simulated provider responses, the contact-index upgrade, production cookies, account-specific order history and wishlists, stock contention, repeated payment confirmation, refund handling, and cart edits during checkout.

## Deployment

### 1. Create one HTTPS Node web service

Connect this repository to a Node host and use the repository root as its working directory. Express serves the built React storefront and all `/api/*` endpoints on the same domain. Direct visits to `/product/:id`, `/cart`, and `/orders` load the storefront. Unknown API endpoints return a JSON 404.

| Host setting | Value |
| --- | --- |
| Node runtime | Node.js 22.14 or later in the 22.x series |
| Build command | `npm ci --prefix backend && npm ci --include=dev --prefix frontend && npm run build --prefix frontend` |
| Start command | `npm start --prefix backend` |
| Port | Express reads the host's `PORT` and defaults to `3000` locally. |

### 2. Set the runtime environment

Set the eight variables from [backend configuration](#3-configure-the-backend) in the host's environment settings. Use a transaction-capable MongoDB deployment, allow connections from the host, and provide the ImageKit keys used for product uploads. Set the following deployment values, replacing the example origin with your actual public domain.

```dotenv
NODE_ENV=production
APP_ORIGIN=https://attyre.example
RAZORPAY_KEY_ID=rzp_test_REPLACE_WITH_YOUR_TEST_KEY_ID
RAZORPAY_KEY_SECRET=REPLACE_WITH_THE_MATCHING_TEST_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET=REPLACE_WITH_YOUR_TEST_WEBHOOK_SECRET
```

`APP_ORIGIN` is the storefront's HTTPS origin. It determines both the Google callback URL and the destination after sign-in. Leave it unset for the default two-server local setup. Authentication cookies are host-only, HTTP-only, and use `SameSite=Lax`. Production adds the `Secure` flag so the browser sends them over HTTPS.

On startup the API connects to MongoDB before listening. For existing installations it creates a unique index covering supplied contact numbers, then retires the legacy `contact_1` index. The database user needs permission to create and drop indexes. This upgrade preserves user documents and allows multiple Google accounts without phone numbers.

### 3. Connect Google and Razorpay

- **Google** — In the Web application OAuth client, add the exact authorized redirect URI `https://attyre.example/api/auth/google/callback`. Keep the localhost callback if you also run the app locally. If the Google consent screen is in testing, add the accounts that will try the demo as test users. [Google OAuth setup](https://developers.google.com/identity/protocols/oauth2/web-server)
- **Razorpay** — Switch the dashboard to **Test Mode**. Use the key pair from that mode and create a test webhook at `https://attyre.example/api/orders/webhook`. Subscribe to `payment.captured` and enter the same signing secret you set in `RAZORPAY_WEBHOOK_SECRET`. The signing secret is separate from the API key secret. [Razorpay webhook setup](https://razorpay.com/docs/webhooks/setup-edit-payments/)

### 4. Verify the hosted demo

1. Open `/products` directly and refresh. Check that `/api/products` returns catalog JSON on the same domain.
2. Sign in with Google, refresh, and open **My orders**. Sign out and confirm that the protected page asks you to sign in again.
3. Use an in-stock variant and complete a Razorpay **test** payment. Confirm the paid order appears, the purchased quantity leaves the cart, and the variant's stock decreases once. Check the test webhook's delivery result in Razorpay before sharing the live link.
