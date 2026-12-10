# Seed Haven BD (`shbdshop.com` & `admin.shbdshop.com`)

Production-oriented Bangladeshi online seed store and merchant admin platform built with **React, TypeScript, Vite, Tailwind CSS**, **Google Apps Script + Google Sheets** backend, **Cloudinary** media storage, and **Cloudflare Pages** static hosting.

---

## 1. Architecture Overview

- **Customer Storefront (`shbdshop.com`)**: Static Vite build (`dist-store/`) communicating with Google Apps Script Web App (`GET` + `text/plain` `POST` with `redirect: 'follow'`).
- **Admin Panel (`admin.shbdshop.com`)**: Separate static Vite PWA build (`dist-admin/`) authenticated via Google Identity Services ID Tokens verified server-side in Apps Script against the `AdminUsers` allowlist.
- **Future Android Admin App**: Consumes the exact same versioned JSON endpoints (`v=1`) in `/gas-backend/Code.gs`.
- **Database**: Private Google Sheet with 22 structured tabs initialized by `initializeSeedHavenDatabase()`.

---

## 2. Google Sheets & Apps Script Setup

1. Create a new private Google Sheet in Google Drive.
2. Open **Extensions → Apps Script**, replace `Code.gs` with `/gas-backend/Code.gs`.
3. Open **Project Settings → Script Properties** and add:
   - `SPREADSHEET_ID`: Your Google Sheet ID
   - `GOOGLE_CLIENT_ID`: Google OAuth 2.0 Web Client ID
   - `OWNER_EMAIL`: Primary owner Google email
   - `CLOUDINARY_CLOUD_NAME`: Cloudinary cloud name
   - `CLOUDINARY_API_KEY`: Cloudinary API key
   - `CLOUDINARY_API_SECRET`: Cloudinary API secret (never put in frontend)
   - `BACKUP_FOLDER_ID`: Optional Google Drive folder ID for backups
4. Run `initializeSeedHavenDatabase()` once in the Apps Script editor and authorize permissions.
5. Click **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Copy the `/exec` URL into `VITE_GAS_API_URL` (and Admin Settings).

### Why `text/plain;charset=utf-8` POST works reliably without Cloudflare Workers
Google Apps Script Web Apps do not respond to CORS `OPTIONS` preflight requests (`application/json` triggers preflight and fails in browsers). Sending `Content-Type: text/plain;charset=utf-8` makes the browser issue a CORS simple request, follow the Apps Script `302` redirect to `script.googleusercontent.com`, and receive a full readable JSON response—never using opaque `no-cors` responses.

---

## 3. Google OAuth Configuration

1. Open [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add **Authorized JavaScript origins**:
   - `https://shbdshop.com`
   - `https://admin.shbdshop.com`
   - `http://localhost:3000` (development)
4. Set `VITE_GOOGLE_CLIENT_ID` in `.env` and `GOOGLE_CLIENT_ID` in Apps Script Properties.

---

## 4. Cloudinary Setup

1. Create a free Cloudinary account.
2. Create an upload folder `seed-haven-bd`.
3. Put `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Apps Script Properties for authenticated signed uploads from the Admin Panel. (Optional unsigned preset can also be configured in `VITE_CLOUDINARY_UPLOAD_PRESET`).

---

## 5. Cloudflare Pages Deployment (Static Only — No Workers / D1)

### Storefront (`shbdshop.com`)
- **Build command**: `npm run build:store`
- **Build output directory**: `dist-store`
- **Custom domains**: `shbdshop.com` and `www.shbdshop.com` (set Cloudflare Bulk Redirect / Page Rule `www.shbdshop.com/* -> https://shbdshop.com/$1` 301).
- **SSL/TLS**: Full (Strict) with Always Use HTTPS enabled.
- **SPA Routing**: `/public/_redirects` (`/* /index.html 200`) is automatically copied into `dist-store`.

### Admin Panel (`admin.shbdshop.com`)
- **Build command**: `npm run build:admin`
- **Build output directory**: `dist-admin`
- **Custom domain**: `admin.shbdshop.com`
- **PWA**: Ships `manifest.webmanifest` + Workbox service worker configured to precache static shell assets only and never cache Google Apps Script admin API responses.

### Dynamic Product SEO on Static Hosting
When new products are added in Google Sheets:
1. Admin Panel includes a **Sitemap XML Generator** in Settings (`SEO & Analytics`) that generates an updated `sitemap.xml` containing all active product and category URLs for re-upload or automated GitHub Action rebuild triggers.
2. Client-side SPA updates `<title>`, `<meta name="description">`, `<link rel="canonical">`, OpenGraph tags, and JSON-LD `Product` / `BreadcrumbList` schema dynamically on every route.

---

## 6. Android Admin App API Contract (`v=1`)

All endpoints return:
```json
{ "ok": true, "version": "1.0.0", "data": {}, "timestamp": "2026-12-06T00:00:00.000Z" }
```
- `GET ?v=1&action=adminBootstrap&idToken=<GIS_ID_TOKEN>`
- `POST` (`text/plain`) `{ "v": "1", "action": "updateOrder" | "upsertProduct" | "adjustStock" | "getCloudinarySignature" | "runBackup", "payload": {}, "idToken": "<GIS_ID_TOKEN>" }`

---

## 7. Feature Completion Checklist

| Area | Status | Notes |
| --- | --- | --- |
| Bilingual Storefront (BN default / EN) & 64 Districts | Implemented & Tested | Pure pricing/validation unit tested + browser verified |
| Cart (LocalStorage), Coupons, Guest Checkout & COD/bKash/Nagad/Rocket | Implemented & Tested | Backend-parity price recalculation & idempotency |
| Order Tracking, Account, Wishlist, Guides, FAQ, Policies, 404 | Implemented & Tested | Redacted public tracking |
| Separate Static Builds (`build:store`, `build:admin`) & Admin PWA | Implemented & Tested | `dist-store/` & `dist-admin/` + Workbox SW |
| Admin Dashboard, Orders, Invoice Print, CSV, Inventory, CMS | Implemented & Tested | Real order-driven KPIs & audit logs |
| Google Apps Script Backend (`/gas-backend/Code.gs`) | Implemented (Pending User GAS Deploy) | Ready to paste into Apps Script & configure Script Properties |
| Live Google OAuth & Cloudinary Cloud Sync | Pending User Credentials | Clean preview mode active until `VITE_GAS_API_URL` / `VITE_GOOGLE_CLIENT_ID` / Cloudinary set |
