# ATTYRE

ATTYRE is a full-stack fashion ecommerce app. Sellers build a catalog of products with individually priced and stocked variants. Shoppers browse the collection, save favorites, and pay through Razorpay. A captured payment updates the order, inventory, and cart together in MongoDB.

| Project links | URL |
| --- | --- |
| Live storefront | _Add the live site URL here_ |
| Loom walkthrough | _Add the Loom video URL here_ |

[Features](#features) · [Tech stack](#tech-stack) · [Project structure](#project-structure) · [Run locally](#run-locally) · [Try a first purchase](#try-a-first-purchase) · [Build and test](#build-and-test)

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

The tests start their own `mongod` processes and supply their own credentials. Install the MongoDB server binary locally even if you use Atlas for development. Put `mongod` on your `PATH`, or set `TEST_MONGOD_BINARY` to its full executable path. The tests cover account-specific order history and wishlists, stock contention, repeated payment confirmation, refund handling, and cart edits during checkout.

## Deployment

Serve `frontend/dist/` from a static host with a fallback to `index.html` for client-side routes. Forward `/api/*` on that origin to Express. The current Google sign-in handler redirects to the local storefront after authentication, so update that redirect for the live domain and register the deployed callback with Google before enabling live sign-in. [Google sign-in handler](backend/src/controllers/auth.controller.js)
