# Fabric WMS — Takka Stock, Customers & Billing

A warehouse system for a real fabric/textile business: multiple shops, a fixed 10-color
palette, stock tracked as individual physical rolls ("takka"), real customer records, and
orders that generate a proper sequential bill once you've picked exactly which pieces go
out the door.

## How it actually works

1. **Stock In** — you record what a party (supplier) delivered: which color, which shop,
   the date, the price per meter they charged you, and the length of each individual piece
   received (a delivery of 3 rolls of different lengths = 3 separate entries).
2. **Create an Order** — pick or add a customer, pick the shop, then for each color you're
   selling enter how many pieces and at what price per meter *for this order* (your selling
   price, independent of what you paid the supplier).
3. **Fulfill the Order** — this is the manual step: for every color on the order, you see
   the actual pieces sitting in that shop (length, source, date received) and tick exactly
   which ones to hand over. You can't confirm until every color has enough pieces selected
   to cover what was ordered — if a color comes up short, that whole fulfillment is
   rejected and **nothing** is deducted from stock, not even the colors that were fine.
4. **The Bill** — once fulfilled, a sequential Bill No. (starting at 1, only ever given to
   orders that actually get fulfilled) is generated automatically, showing the customer,
   shop, each color's pieces/meters/rate/amount, and the grand total. Printable.

## No seeded fake account

There's no demo admin login. Run the seed script (it only adds the 10 colors — that's
fixed reference data, not a user), then just go to `/register`, sign up, and you're
immediately a full-access user. Add your own shops from there.

## Folder structure

```
fabric-wms/
├── client/
│   └── src/
│       ├── api/          client.js (axios + token refresh), auth.js, resources.js
│       ├── components/   Modal, CustomerCombobox, Bill, StatCard, ProtectedRoute
│       ├── contexts/     AuthContext.jsx
│       ├── layouts/      AppLayout.jsx
│       └── pages/        Login, Register, Dashboard, StockPage, OrdersPage, WarehousesPage
├── server/
│   └── src/
│       ├── controllers/
│       │   ├── takkaController.js     stock in, stock levels, available pieces, transfer
│       │   ├── orderController.js     create order, priority queue, manual fulfillment + billing
│       │   ├── customerController.js  search/create customers
│       │   ├── colorController.js     fixed palette, capped at 10
│       │   ├── warehouseController.js
│       │   └── authController.js
│       ├── routes/
│       ├── middlewares/  auth.js, rbac.js, errorHandler.js
│       └── config/db.js
│   └── prisma/
│       ├── schema.prisma
│       └── seed.js       seeds ONLY the 10 colors — nothing else
└── docker/docker-compose.yml
```

## Data model

- **Customer** — name, phone. Searchable from the order form; add new inline.
- **Color** — the fixed 10-color palette.
- **Takka** — one physical roll: color, shop, source, received date, cost price/meter,
  original meters, remaining meters (0 once sold or transferred — a roll is never split).
- **StockMovement** — full audit log of every roll's movements.
- **Order → OrderItem → OrderItemAllocation** — an order has up to 10 items (one per
  color), each with pieces requested and the selling price quoted for this order.
  `OrderItemAllocation` records exactly which physical rolls were used to fulfill each
  line, which is what the bill is built from.
- **`Order.invoiceNumber`** — a plain sequential integer, assigned only at fulfillment
  time (never for pending/cancelled orders), starting at 1.

## Design choices worth knowing

- **Pieces, not raw meters, are the unit of an order.** "10 pieces of Red" matches how a
  shop actually thinks and talks about stock.
- **Fulfillment is manual, not automatic FIFO.** You see the real pieces (with source and
  date) and choose. This matches how a shopkeeper actually hands fabric to a customer —
  they look at what's on the shelf and pick.
- **A roll is atomic.** Transfers move whole pieces between shops (just reassigning which
  shop they're in) rather than splitting meters across batches — there's no partial-roll
  bookkeeping anywhere in the system.
- **Selling price lives on the order, cost price lives on the roll.** These are
  deliberately separate — margins vary order to order.

## Visual design

Cream/terracotta palette (`tailwind.config.js`), Fraunces for headings + Inter for body
text, animated stat counters, a horizontally-scrolling color-swatch row on the dashboard,
and fade/slide transitions on modals and page loads (`src/index.css`,
`tailwind.config.js` `keyframes`). No extra animation library — all done with Tailwind's
`@keyframes`/`animation` extensions to keep dependencies minimal.

## Local setup

### 1. Database
```bash
cd docker
docker compose up -d postgres
```

### 2. Backend
```bash
cd server
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed           # only seeds the 10 colors
npm run dev            # http://localhost:5000
```

### 3. Frontend
```bash
cd client
cp .env.example .env
npm install
npm run dev             # http://localhost:5173
```

Go to `http://localhost:5173/register`, sign up, and start adding your own shops.

## Verified before delivery

- All 22 backend `.js` files pass `node --check`.
- The frontend was installed and taken through a full `vite build` — compiles clean.
- Not verified here: `prisma migrate dev` against a live Postgres — this sandbox blocks
  the network domain Prisma's engine binary downloads from. It'll pull fine on your own
  machine with normal internet access; that's the one step to run first and confirm.

## Try the all-or-nothing rule yourself

1. Stock in 3 pieces of Red (any lengths) into a shop.
2. Create an order for 5 pieces of Red.
3. Try to fulfill it — the "Confirm Fulfillment" button stays disabled because you can
   only select 3 of the 5 required, and the count shows in red.
4. Lower the order to 3 pieces (or stock in 2 more), select them, confirm — the bill
   generates with Bill No. 1.
