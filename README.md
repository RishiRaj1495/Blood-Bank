# 🩸 BloodBank — Full-Stack Blood Bank Management System

> **Built by Rishi Raj** — BTech Project  
> React + TypeScript + Flask + Firebase Firestore + JWT Auth + Vercel

A production-ready Blood Bank Management System connecting donors, recipients, and administrators. Features real-time inventory, email verification, role-based dashboards, and full admin control.

---

## 📁 Project Structure

```
blood-bank/
├── api/
│   ├── index.py              # Flask app (all API endpoints)
│   ├── requirements.txt      # Python dependencies
│   └── serviceAccount.json   # ← YOU ADD THIS (never commit!)
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   └── Navbar.tsx
│   │   └── shared/
│   │       ├── BloodGroupBadge.tsx
│   │       ├── ProtectedRoute.tsx
│   │       └── StatusBadge.tsx
│   ├── context/
│   │   └── AuthContext.tsx
│   ├── lib/
│   │   └── api.ts            # Typed API client
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   └── VerifyEmailPage.tsx
│   │   ├── donor/
│   │   │   └── DonorDashboard.tsx
│   │   ├── recipient/
│   │   │   └── RecipientDashboard.tsx
│   │   ├── admin/
│   │   │   └── AdminDashboard.tsx
│   │   ├── HomePage.tsx
│   │   ├── AboutPage.tsx
│   │   └── SearchBloodPage.tsx
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── public/
│   └── favicon.svg
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
├── vercel.json
├── firestore.rules
├── firestore.indexes.json
├── .env.local.example
└── README.md
```

---

## 🔐 Features

| Feature | Details |
|---|---|
| **Authentication** | JWT (httpOnly cookies), bcrypt (12 rounds), refresh tokens |
| **Email Verification** | Resend API — 24-hour token |
| **Account Lockout** | 5 failed attempts → 30-min lock |
| **Rate Limiting** | Login: 10/15min, Register: 10/hr |
| **Roles** | DONOR / RECIPIENT / ADMIN (role-based dashboards) |
| **Donations** | Record → Admin approves → Inventory auto-updates |
| **Blood Requests** | Submit → Admin approves/fulfils → Inventory deducted |
| **Inventory** | Per blood-group tracking, admin editable |
| **Admin Charts** | Recharts bar chart for inventory |
| **Search** | Public donor search by blood group |

---

## 🚀 Local Development Setup

### Step 1 — Clone and Install Frontend

```bash
git clone https://github.com/YOUR_USERNAME/blood-bank.git
cd blood-bank
npm install
```

### Step 2 — Set Up Python Environment

```bash
cd api
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
cd ..
```

### Step 3 — Firebase Project Setup

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click **Add project** → name it (e.g., `blood-bank-dev`)
3. Disable Google Analytics (optional) → **Create project**
4. In the left sidebar: **Firestore Database** → **Create database**
   - Choose **Start in production mode**
   - Select a region (e.g., `asia-south1` for India)
5. Go to **Project Settings** → **Service Accounts** tab
6. Click **Generate new private key** → **Generate key**
7. Rename the downloaded file to `serviceAccount.json`
8. Move it to `api/serviceAccount.json`

> ⚠️ **NEVER commit `serviceAccount.json` to git!** It's in `.gitignore`.

#### Deploy Firestore Rules

```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # select your project
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
```

### Step 4 — Set Up Resend (Email)

1. Go to [resend.com](https://resend.com) and create a free account
2. **API Keys** → **Create API Key** → copy it
3. (Optional) Add and verify your own domain for `EMAIL_FROM`
   - For dev/testing, you can use `onboarding@resend.dev` as FROM (Resend's default sandbox)

### Step 5 — Environment Variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
VITE_API_URL=/api
FLASK_SECRET_KEY=<run: python -c "import secrets; print(secrets.token_hex(32))">
JWT_SECRET=<run: python -c "import secrets; print(secrets.token_hex(32))">
FLASK_ENV=development
FIREBASE_SERVICE_ACCOUNT_PATH=./api/serviceAccount.json
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxx
EMAIL_FROM=onboarding@resend.dev
FRONTEND_URL=http://localhost:5173
```

### Step 6 — Run Both Servers

**Terminal 1 — Flask API:**
```bash
cd api
source venv/bin/activate   # or venv\Scripts\activate on Windows
python index.py
# → Running on http://localhost:5000
```

**Terminal 2 — React Frontend:**
```bash
npm run dev
# → Running on http://localhost:5173
```

Vite proxies `/api/*` to Flask automatically.

---

## 👤 Create Admin User

After registering a user, manually update their role in Firestore:

1. Firebase Console → Firestore → `users` collection
2. Find the user document
3. Change `role` from `"DONOR"` to `"ADMIN"`
4. Set `isVerified` to `true` (to skip email requirement in testing)

---

## 🌐 Deploy to Vercel

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/blood-bank.git
git push -u origin main
```

### Step 2 — Import on Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project**
2. Import your GitHub repository
3. Framework Preset: **Vite**
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Click **Deploy** (it will fail — we need env vars first)

### Step 3 — Set Environment Variables on Vercel

Go to your project → **Settings** → **Environment Variables**. Add:

| Variable | Value |
|---|---|
| `FLASK_SECRET_KEY` | (generate with python) |
| `JWT_SECRET` | (generate with python) |
| `FLASK_ENV` | `production` |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Paste entire `serviceAccount.json` content as a string |
| `RESEND_API_KEY` | `re_xxxxxxxxxxxxx` |
| `EMAIL_FROM` | `noreply@yourdomain.com` |
| `FRONTEND_URL` | `https://your-app.vercel.app` |

> For `FIREBASE_SERVICE_ACCOUNT_JSON`: open `serviceAccount.json`, copy ALL its contents, and paste as the value (the Flask app auto-parses it with `json.loads()`).

### Step 4 — Redeploy

**Deployments** tab → click **Redeploy** on the latest build.

### Step 5 — Verify Routes

In Vercel Settings → **Functions** tab, check that `api/index.py` shows as a serverless function.

Test endpoints:
- `https://your-app.vercel.app/` → React SPA
- `https://your-app.vercel.app/api/health` → `{"status":"ok"}`

---

## 🧪 End-to-End Testing Guide

### 1. Registration & Email Verification
```
1. Open http://localhost:5173/register
2. Register as DONOR (fill all fields)
3. Check email for verification link
4. Click link → should redirect to success page
5. Login at /login
```

### 2. Donor Flow
```
1. Login as DONOR
2. Go to /donor dashboard
3. Click "+ Record Donation"
4. Fill blood group, units, date → Submit
5. Status shows "PENDING"
```

### 3. Admin Approval
```
1. Login as ADMIN (must manually set role in Firestore)
2. Go to /admin → "Donations" tab
3. Approve the pending donation
4. Check "Inventory" tab — units should have increased
```

### 4. Recipient Flow
```
1. Login as RECIPIENT
2. Go to /recipient dashboard
3. View current inventory
4. Submit a new blood request
5. Admin → Requests tab → Approve → Fulfill
6. Inventory should decrease when fulfilled
```

### 5. API Testing with curl
```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","fullName":"Test User","role":"DONOR"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"test@example.com","password":"password123"}'

# Get inventory (public)
curl http://localhost:5000/api/inventory

# Auth-protected route
curl http://localhost:5000/api/auth/me -b cookies.txt
```

---

## 🔒 Security Notes

- **Passwords**: bcrypt with 12 salt rounds
- **JWT**: access tokens expire in 15 minutes; refresh tokens in 7 days
- **Cookies**: `httpOnly`, `Secure` (prod), `SameSite=None` (prod) / `Lax` (dev)
- **Token rotation**: refresh token is rotated on every use
- **Reuse detection**: old refresh tokens are invalidated immediately
- **Account lockout**: 5 failed logins → 30-minute lockout
- **Firestore**: All client SDK access denied; only Admin SDK (backend) can read/write
- **Input validation**: All endpoints validate input before DB operations

---

## 📊 Database Schema

### `users/{userId}`
```json
{
  "email": "user@example.com",
  "passwordHash": "$2b$12$...",
  "role": "DONOR | RECIPIENT | ADMIN",
  "isVerified": false,
  "refreshToken": null,
  "failedLoginAttempts": 0,
  "lockedUntil": null,
  "createdAt": "<timestamp>"
}
```

### `profiles/{userId}`
```json
{
  "userId": "...",
  "fullName": "Rishi Raj",
  "bloodGroup": "B_POS",
  "phone": "+91 98765 43210",
  "dateOfBirth": "2003-01-15",
  "address": "Ranchi, Jharkhand",
  "lastDonated": null
}
```

### `donations/{autoId}`
```json
{
  "donorId": "...",
  "units": 1,
  "donationDate": "2024-01-15",
  "bloodGroup": "B_POS",
  "notes": "Camp donation",
  "status": "PENDING | APPROVED | REJECTED",
  "createdAt": "<timestamp>"
}
```

### `bloodInventory/{bloodGroup}`
```json
{
  "units": 15,
  "updatedAt": "<timestamp>"
}
```
Doc IDs: `A_POS`, `A_NEG`, `B_POS`, `B_NEG`, `AB_POS`, `AB_NEG`, `O_POS`, `O_NEG`

### `bloodRequests/{autoId}`
```json
{
  "requesterId": "...",
  "bloodGroup": "O_NEG",
  "units": 2,
  "hospitalName": "AIIMS Delhi",
  "status": "PENDING | APPROVED | FULFILLED | REJECTED",
  "createdAt": "<timestamp>"
}
```

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS v3 |
| Routing | React Router v6 |
| Notifications | react-hot-toast |
| Charts | Recharts |
| Backend | Python Flask 3 |
| Database | Firebase Firestore (via Admin SDK) |
| Auth | JWT (PyJWT) + bcrypt |
| Email | Resend |
| Hosting | Vercel (SPA + Serverless Python) |

---

## 📝 License

MIT — feel free to use, modify, and distribute.

---

*Made with ❤️ by Rishi Raj for BTech project*
