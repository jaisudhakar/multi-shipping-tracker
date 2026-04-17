# Multi Shipping Tracker — Shopify App
## Complete Setup & Installation Guide

---

## 📋 What This App Does

- Adds **multiple shipping carriers + tracking codes** to any Shopify order
- Supports: **DHL, FedEx, UPS, Royal Mail, India Post, Delhivery, Custom carriers**
- Auto-generates tracking links for each carrier
- Dashboard showing all tracking entries per order
- CSV export of all tracking data
- Public API endpoint for theme/external integrations
- Clean Polaris UI embedded inside Shopify Admin

---

## 🛠 Requirements

| Tool | Version |
|------|---------|
| Node.js | 18.20.4 or higher |
| npm | 8+ |
| Shopify CLI | 3.x |
| Shopify Partner Account | Required |
| Development Store | Required |

---

## 📁 Folder Structure

```
multi-shipping-tracker/
├── app/
│   ├── routes/
│   │   ├── app._index.jsx          ← Dashboard (home page)
│   │   ├── app.jsx                 ← App shell layout
│   │   ├── app.orders.jsx          ← Orders list page
│   │   ├── app.orders.$orderId.jsx ← Add/manage tracking per order
│   │   ├── app.orders.export.jsx   ← CSV export
│   │   ├── api.tracking.jsx        ← Public tracking API
│   │   ├── auth.$.jsx              ← Auth catch-all
│   │   ├── auth.login.jsx          ← Login page
│   │   └── webhooks.jsx            ← Webhook handler
│   ├── shopify.server.js           ← Shopify app config + Prisma
│   └── root.jsx                    ← Remix root layout
├── prisma/
│   ├── schema.prisma               ← DB schema (Session + OrderTracking)
│   └── migrations/                 ← SQL migrations
├── shopify.app.toml                ← App config (update with your credentials)
├── vite.config.js
├── package.json
└── .env.example
```

---

## 🚀 Step-by-Step Setup

### STEP 1 — Install Shopify CLI

```bash
npm install -g @shopify/cli @shopify/app
```

Verify installation:
```bash
shopify version
```

---

### STEP 2 — Create App in Shopify Partner Dashboard

1. Go to [partners.shopify.com](https://partners.shopify.com)
2. Click **Apps → Create app → Create app manually**
3. Give it a name: `Multi Shipping Tracker`
4. Note down:
   - **API Key** (Client ID)
   - **API Secret** (Client Secret)
5. Under **App setup → URLs**, you will fill these in after Step 5

---

### STEP 3 — Extract & Install the App

```bash
# Extract the ZIP
unzip multi-shipping-tracker.zip
cd multi-shipping-tracker

# Install dependencies
npm install
```

---

### STEP 4 — Configure Environment Variables

```bash
# Copy the example env file
cp .env.example .env
```

Edit `.env` with your values:

```env
SHOPIFY_API_KEY="paste_your_api_key_here"
SHOPIFY_API_SECRET="paste_your_api_secret_here"
SCOPES="write_orders,read_orders,read_fulfillments,write_fulfillments"
DATABASE_URL="file:./prisma/dev.db"
```

> ⚠️ Never commit `.env` to Git. It is already in `.gitignore`.

---

### STEP 5 — Update shopify.app.toml

Open `shopify.app.toml` and update:

```toml
client_id = "YOUR_API_KEY_HERE"
dev_store_url = "your-dev-store.myshopify.com"
```

---

### STEP 6 — Set Up the Database

```bash
# Generate Prisma client
npx prisma generate

# Run migrations (creates dev.db with all tables)
npx prisma migrate deploy
```

You can verify the DB was created:
```bash
ls prisma/
# Should show: dev.db, schema.prisma, migrations/
```

---

### STEP 7 — Start Development Server

```bash
npm run dev
```

Shopify CLI will:
1. Open a browser to authenticate with your Partner account
2. Ask you to select your development store
3. Start a tunnel (ngrok-style) automatically
4. Give you a URL like: `https://xxxx.trycloudflare.com`

---

### STEP 8 — Install on Dev Store

After `npm run dev` starts:
1. Shopify CLI will print an install URL
2. Open it in your browser
3. Click **Install** on your dev store
4. You'll be redirected into the embedded app

---

## 📱 Using the App

### Home Dashboard
- Shows total tracking entries added
- Shows 5 most recent tracking entries

### Order Tracking Page (`/app/orders`)
- Lists all your Shopify orders (last 50)
- Shows fulfillment status badge
- Shows how many trackings each order has
- Search by order number or customer email

### Add Tracking (`/app/orders/{orderId}`)
1. Select carrier from dropdown
2. If **Custom** is selected — enter carrier name manually
3. Enter the tracking code
4. Optionally add a note (e.g. "Parcel 1 of 2")
5. Click **Add Tracking Entry**

Tracking links are auto-generated for:
- DHL → dhl.com
- FedEx → fedex.com
- UPS → ups.com
- Royal Mail → royalmail.com
- Delhivery → delhivery.com
- India Post → indiapost.gov.in

### Export Tracking Data
Visit:
```
https://your-tunnel-url/app/orders/export
```
Downloads a CSV with all tracking entries.

---

## 🌐 Public API (for Theme Integration)

Fetch tracking data for an order via:

```
GET /api/tracking?shop=your-store.myshopify.com&orderId=12345
```

Response:
```json
{
  "trackings": [
    {
      "carrier": "DHL",
      "trackingCode": "1234567890",
      "trackingUrl": "https://www.dhl.com/en/express/tracking.html?AWB=1234567890",
      "note": "Parcel 1 of 2",
      "createdAt": "2024-10-01T10:00:00.000Z"
    }
  ]
}
```

You can call this from your Shopify theme's order status page using JavaScript fetch.

---

## 🚀 Deploy to Production

### Option A — Fly.io (Recommended)

```bash
# Install flyctl
curl -L https://fly.io/install.sh | sh

# Login
fly auth login

# Launch app
fly launch

# Set secrets
fly secrets set SHOPIFY_API_KEY=xxx SHOPIFY_API_SECRET=xxx DATABASE_URL=file:./prisma/prod.db

# Deploy
fly deploy
```

### Option B — Railway

1. Push code to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Add environment variables from `.env`
4. Railway auto-detects Node.js and deploys

### Option C — Render

1. Push code to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Build command: `npm install && npx prisma generate && npx prisma migrate deploy && npm run build`
4. Start command: `npm run start`
5. Add environment variables

After deploying, update `shopify.app.toml` with your production URL and run:
```bash
shopify app deploy
```

---

## 🔧 Common Issues & Fixes

### Issue: `Error: SHOPIFY_API_KEY is not set`
**Fix:** Make sure `.env` file exists and has correct values. Run `npm run dev` from the project root.

### Issue: Prisma migration error
**Fix:**
```bash
npx prisma migrate reset   # WARNING: clears DB
npx prisma migrate deploy
```

### Issue: App not loading in Shopify Admin
**Fix:** Make sure the tunnel URL in `shopify.app.toml` matches what Shopify CLI generated. Run `shopify app config link` to resync.

### Issue: Orders not loading
**Fix:** Make sure your app scopes include `read_orders`. Check `shopify.app.toml`:
```toml
scopes = "write_orders,read_orders,read_fulfillments,write_fulfillments"
```
Then re-install the app on your dev store.

### Issue: `PrismaClientKnownRequestError`
**Fix:** Run `npx prisma generate` again after any schema changes.

---

## 📦 Database Schema Reference

### OrderTracking Table

| Column | Type | Description |
|--------|------|-------------|
| id | Int (auto) | Primary key |
| shop | String | Shopify store domain |
| orderId | String | Shopify GID (gid://shopify/Order/xxx) |
| orderName | String | Human-readable order name (#1001) |
| carrier | String | Carrier name |
| trackingCode | String | Tracking number |
| trackingUrl | String? | Auto-generated tracking link |
| note | String? | Optional note |
| createdAt | DateTime | Auto timestamp |
| updatedAt | DateTime | Auto-updated timestamp |

---

## 📞 Support

Built by Sudhakar | Shopify Partners Program

For issues, check:
- Shopify CLI docs: https://shopify.dev/docs/apps/tools/cli
- Remix docs: https://remix.run/docs
- Prisma docs: https://www.prisma.io/docs
- Shopify App Remix: https://shopify.dev/docs/api/shopify-app-remix

