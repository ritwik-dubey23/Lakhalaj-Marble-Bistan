# Lakhlaj Marble (लखलाज मार्बल) — Next.js Full-Stack Showroom & Owner Admin Panel

A single-project **Next.js (App Router)** full-stack web application for **Lakhlaj Marble (लखलाज मार्बल)**, Bistan (District Khargone, Madhya Pradesh), ready for deployment on **Vercel** with **MongoDB Atlas** and **Cloudinary**.

---

## Features

- **Public Showroom Website**: Hindi + English showroom catalog, responsive mobile/desktop left navigation sidebar, category photo galleries, full-screen photo viewer with swipe navigation, direct WhatsApp photo sharing to Hariom Nayak, automatic homepage showroom slideshow, and bilingual footer with Call & WhatsApp buttons.
- **Owner Admin Panel (`/admin/login`)**: Signed HTTP-only cookie authentication with a dedicated 7-section dashboard:
  1. Dashboard Overview
  2. Manage Categories (Create, Edit Hindi/English names, Reorder, Safe Delete with photo-handling options)
  3. Manage Photos (Multi-photo Cloudinary uploads & deletion per category)
  4. Manage Homepage Slideshow (Upload, replace, reorder, toggle, and edit slides & showroom headings)
  5. Manage Shop / Showroom Details & Admin Password Change
  6. Manage Website Content (Bilingual headings, descriptions, and footer copy)
  7. Secure Logout

---

## Environment Variables (Configure in Vercel & Local `.env`)

Copy `.env.example` to `.env` locally (never commit `.env`), and add these variables under **Vercel → Project Settings → Environment Variables**:

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `CLOUDINARY_URL` | Yes | Cloudinary connection URL (`cloudinary://key:secret@cloud`) |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `ADMIN_NAME` | Yes | Owner display name (e.g. `Hariom Nayak`) |
| `ADMIN_EMAIL` | Yes | Owner login email address |
| `ADMIN_PASSWORD_HASH` | Yes | Salted `scrypt:<salt>:<hash>` password hash (use `:` delimiters) |
| `AUTH_SECRET` | Yes | Random 32+ character secret used to sign admin session cookies |

Generate a `scrypt:` password hash locally using Node.js:

```bash
node -e "const c=require('crypto');const s=c.randomBytes(16).toString('hex');console.log('scrypt:'+s+':'+c.scryptSync('YOUR_PASSWORD',s,64).toString('hex'))"
```

---

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## Deploy to Vercel via GitHub

1. Push this repository to GitHub (`.env` and `.data/` are already excluded by `.gitignore`).
2. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
3. Framework Preset: **Next.js** (auto-detected). Build Command: `npm run build`.
4. Add the required MongoDB, Cloudinary, and Admin environment variables listed above.
5. Click **Deploy**.
