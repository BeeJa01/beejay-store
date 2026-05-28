# ARKADE — E-Commerce Store

A full-stack e-commerce application built with Express.js, SQLite, and vanilla JS.

## Features

- **Product Listings** — Grid with filtering by category, search, and sort
- **Product Detail Pages** — Full descriptions, stock info, quantity selector
- **Shopping Cart** — Persistent cart (localStorage), qty controls, live totals
- **User Auth** — Register / login / logout with bcrypt password hashing
- **Order Checkout** — Shipping form, stock validation, atomic DB transactions
- **Order History** — View all past orders with status tracking
- **SQLite Database** — Products, users, orders, order_items tables
- **Session Management** — Server-side sessions persisted to SQLite

## Tech Stack

| Layer    | Technology                        |
|----------|-----------------------------------|
| Frontend | HTML5, CSS3, Vanilla JavaScript   |
| Backend  | Node.js + Express.js              |
| Database | SQLite via better-sqlite3         |
| Auth     | bcryptjs + express-session        |
| Storage  | connect-sqlite3 (session store)   |

## Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start

# Or for development with auto-reload:
npm run dev

# 3. Open in browser
open http://localhost:3000
```

## Project Structure

```
ecommerce/
├── server.js              # Express app entry point
├── package.json
├── db/
│   └── database.js        # SQLite setup + seed data (12 products)
├── routes/
│   ├── auth.js            # POST /register, /login, /logout, GET /me
│   ├── products.js        # GET /products, GET /products/:id
│   └── orders.js          # POST /orders, GET /orders, GET /orders/:id
├── middleware/
│   └── auth.js            # requireAuth middleware
└── public/
    ├── index.html         # SPA shell
    ├── css/
    │   └── main.css       # Full styling (luxury editorial aesthetic)
    └── js/
        └── app.js         # Frontend app logic (routing, cart, API calls)
```

## API Endpoints

### Auth
- `POST /api/auth/register` — `{ name, email, password }`
- `POST /api/auth/login`    — `{ email, password }`
- `POST /api/auth/logout`
- `GET  /api/auth/me`       — Returns current session user

### Products
- `GET /api/products`                     — All products (supports `?category=&search=&sort=&order=`)
- `GET /api/products/:id`                 — Single product

### Orders (auth required)
- `POST /api/orders`         — `{ items: [{id, quantity}], shipping_address: {...} }`
- `GET  /api/orders`         — User's order history
- `GET  /api/orders/:id`     — Single order with items

## Database Schema

```sql
users        (id, name, email, password, created_at)
products     (id, name, description, price, stock, category, image, badge, created_at)
orders       (id, user_id, total, status, shipping_address, created_at)
order_items  (id, order_id, product_id, quantity, price)
```

The database is auto-created and seeded with 12 demo products on first run.

## Design

Editorial luxury aesthetic — Playfair Display serif headlines, warm cream palette,
gold accents, smooth animations, fully responsive from mobile to desktop.
