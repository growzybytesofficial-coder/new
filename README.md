# IT SAATHI - MySQL-backed E-commerce Website

**Smart Tech, Trusted Service**  
An enterprise-grade, high-performance, and secure e-commerce web platform engineered for IT accessories, CCTV solutions, and networking products.

---

## 📂 Monorepo Folder Structure

```
it-saathi/
├── frontend/             # Premium React + Vite + Tailwind CSS Storefront
├── admin/                # Dedicated React Admin Control Panel
├── backend/              # Node.js + Express.js Security-focused API Server
│   ├── src/
│   │   ├── config/       # Databases, Cloud Services, Payment Gateways config
│   │   ├── controllers/  # REST Endpoints logic controllers
│   │   ├── middleware/   # Role Auth, Error boundaries, Upload, Rate Limiting
│   │   ├── models/       # MySQL-backed data access
│   │   ├── routes/       # API routers mappings
│   │   ├── services/     # Third-party utilities (Emails, Payment verification)
│   │   ├── utils/        # Token generators, formatting helpers
│   │   ├── validators/   # Input sanitization and validators (express-validator)
│   │   ├── seed/         # Admin and database bootstrapping scripts
│   │   ├── app.js        # Express app and dev routing logic
│   │   └── server.js     # Server launcher and DB connectors
│   └── package.json
├── README.md
└── package.json          # Root Monorepo configuration with npm Workspaces
```

---

## 🛠️ Technology Stack & Architecture

- **Frontend & Admin**: React.js 18, Vite, Tailwind CSS, Lucide Icons, React Router DOM v6
- **Backend**: Node.js, Express.js (RESTful architecture)
- **Database**: MySQL + mysql2
- **Security**: JWT Access/Refresh tokens (HTTPOnly cookies), bcrypt password hashing, CORS whitelist, Helmet headers, express-rate-limit, request validation (express-validator)
- **Communications**: Nodemailer SMTP / Ethereal Fallback
- **Media**: Cloudinary + Multer
- **Payment**: Razorpay SDK + Cash on Delivery

---

## 🚀 Getting Started (Phase 1 Local Setup)

### 1. Configure Environment Variables
Copy `.env.example` to `.env` in both the **root** folder and `/backend` folder:
```bash
cp .env.example .env
cp .env.example backend/.env
```
Fill in the MySQL connection settings (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`) plus SMTP details, JWT secrets, Cloudinary keys, and Razorpay API keys in `.env`. Keep `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` in the backend environment only; do not put them in frontend build variables. In Admin Panel → Sales Desk → Payment Activity, check the gateway status, view verified payment activity, and enable or disable online payments. For customer login and registration OTP, set `MSG91_AUTH_KEY` and `MSG91_OTP_TEMPLATE_ID` from your MSG91 account, and configure working SMTP credentials. The approved MSG91 template must contain `##OTP##`. For local setup, update the root `.env` file (it loads before `backend/.env` and takes precedence for duplicate variables). After testing SMS and email delivery, set `OTP_AUTH_ENABLED=true` and `EMAIL_ENABLED=true` there and restart the API. Admin login remains password-only unless `ADMIN_OTP_AUTH_ENABLED=true` is explicitly set. OTP is otherwise disabled by default.
The backend creates its MySQL tables on startup and imports existing local JSON records once. Admin and staff credentials are stored separately in `admin_users`; startup migrates existing `admin`, `manager`, and `staff` records out of `users` while preserving their password hashes. Customer accounts remain in `users`.

### 2. Install Dependencies
Since we are using **npm Workspaces**, run the installation once at the root:
```bash
npm install
```

### 3. Seed Default Admin Account
Bootstrap your MySQL database with the configured administrator account:
```bash
node backend/src/seed/seedAdmin.js
```
- **Username**: the `ADMIN_EMAIL` value from `.env`
- **Password**: the `ADMIN_PASSWORD` value from `.env`
- **Role**: `admin`
- **Note**: The user has the `forcePasswordChange` flag set to `true` for security compliance.

### 4. Run the Development Server
Launch the backend server (which serves the API and mounts the dynamic Vite middleware on port 3000):
```bash
npm run dev
```

### 5. Connect Shipmozo
Set `INTEGRATION_ENCRYPTION_KEY` in the backend environment to a unique random value of at least 32 characters, then restart the backend. In Admin Panel → Integration Apps, enter the Public Key and Private Key from Shipmozo and select the pickup warehouse. The keys are encrypted before they are saved in MySQL.

To book a shipment, open an order and enter the consignee city/state and parcel weight/dimensions. Click Check live rates, select a service, push the order, then click Confirm & assign. For a previously pushed order, check rates again using its saved parcel. A changed estimate requires a fresh selection. Manual selection works without a Shipmozo auto-assign rule. Check automatic pickup before using Schedule pickup. Use Sync tracking and Get label after an AWB is issued. These actions are manual so an order is not sent to a carrier without an admin choosing to do so.

### 6. Connect AiSensy WhatsApp
Set the same backend `INTEGRATION_ENCRYPTION_KEY`, then open Admin Panel → Integration Apps. Save the AiSensy API Campaign key and the exact name of a live API campaign that uses an approved template. At checkout, customers can optionally consent to order-related WhatsApp updates. For opted-in orders, an admin can open the order, enter template parameters in the approved template's required order, and queue the message. AiSensy's API response means queued, not delivered.

### 7. Configure Razorpay webhooks

Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in the backend environment. In the Razorpay Dashboard, add the public API URL ending in `/api/payments/webhook` and subscribe to `payment.authorized`, `payment.captured`, and `payment.failed`. The admin Payment Activity screen shows the configured test/live mode, gateway controls, payment attempts, and signed webhook events. Payment statuses are only advanced by server-side signature checks/provider events; admins cannot manually mark an unverified payment as paid.

---

## 🌐 Production API on Cloud Run

The storefront and admin panel can call a separately deployed API by setting
`VITE_API_URL` to the Cloud Run service URL when building the frontend and admin:

```bash
$env:VITE_API_URL = 'https://your-cloud-run-service.run.app'
npm run build
```

Set these variables on the Cloud Run service (use Secret Manager for credentials
and signing secrets):

- `NODE_ENV=production`
- `CLIENT_URL=https://your-storefront-domain`
- `ADMIN_URL=https://your-admin-domain` (use the same origin if the admin is at `/admin`)
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`

For Hostinger MySQL, enable remote access only for the API server's fixed outbound
IP. Cloud Run's default outbound IP is not fixed; configure Cloud Run VPC egress
through Cloud NAT with a reserved static IP, then allowlist that address in
Hostinger. Do not allow connections from every IP. Deploy the API, verify
`https://your-cloud-run-service.run.app/api/health` reports `"database":"connected"`,
then rebuild/redeploy the frontend with its actual API URL.

---

## 🧪 Postman / API Testing Guide

### 📍 Core Auth API Endpoints (Port 3000 / 5000)

1. **Register Customer**
   - **Method**: `POST`
   - **URL**: `http://localhost:3000/api/auth/register`
   - **Headers**: `Content-Type: application/json`
   - **Body (JSON)**:
     ```json
     {
       "name": "John Doe",
       "email": "johndoe@example.com",
       "password": "SecurePassword123",
       "phone": "+919876543210"
     }
     ```

2. **Login User (Admin / Customer)**
   - **Method**: `POST`
   - **URL**: `http://localhost:3000/api/auth/login`
   - **Headers**: `Content-Type: application/json`
   - **Body (JSON)**:
     ```json
     {
       "email": "<ADMIN_EMAIL from .env>",
       "password": "<ADMIN_PASSWORD from .env>"
     }
     ```
   - **Expected Response**: Returns an `accessToken` in the JSON body, and sets a secure `refreshToken` as an `httpOnly` cookie.

3. **Get My Profile (Protected)**
   - **Method**: `GET`
   - **URL**: `http://localhost:3000/api/auth/me`
   - **Headers**: `Authorization: Bearer <Your_Access_Token>`

4. **Refresh Session**
   - **Method**: `POST`
   - **URL**: `http://localhost:3000/api/auth/refresh`
   - **Cookies**: Requires `refreshToken` cookie.
   - **Expected Response**: Generates and returns a fresh short-lived `accessToken`.

5. **Forgot Password**
   - **Method**: `POST`
   - **URL**: `http://localhost:3000/api/auth/forgot-password`
   - **Body**: `{"email": "admin@itsaathi.in"}`

6. **Reset Password**
   - **Method**: `POST`
   - **URL**: `http://localhost:3000/api/auth/reset-password/<token_received_in_email>`
   - **Body**: `{"password": "NewSecurePassword2026"}`

---

## 🔒 Security Measures Implemented
- **Salt-and-Hash Password Security**: Schema-level password hashing prevents cleartext storage.
- **Double Token Refresh Flow**: Keeps active access credentials short-lived (15 mins) and securely refreshes using cookies (7 days), protecting against credential hijacking.
- **Strict Rate Limiting**: Limiters added on public auth and inquiries APIs to prevent abuse.
- **CORS Allowed Origins Enforcement**: Configured dynamically based on environment configuration.
- **Helmet Headers Integrations**: Hardens the HTTP server headers.

---

## Hostinger Static Frontend Deployment

Build the production files from the repository root:

```powershell
npm install
npm run build
```

In Hostinger File Manager, upload the **contents** of the root `dist/` folder to
`public_html/` (not the repository source folders and not the `dist` folder
itself). The admin panel is included at `public_html/admin/`. Replace the old
deployment files so the new `index.html` points to the newly generated,
content-hashed assets. The included `.htaccess` files prevent HTML entry pages
from being cached while allowing hashed JavaScript and CSS assets to be cached.

The storefront login and banner content also need a live backend API. If the
API is hosted on another origin, set `VITE_API_URL` before building, for example:

```powershell
$env:VITE_API_URL = 'https://your-api-domain'
npm run build
```

Make sure the API allows the storefront and admin origins in `CLIENT_URL` and
`ADMIN_URL`. Admin-managed banners are stored by the production API/database;
editing them in a local environment does not automatically copy them to
Hostinger. Update the banners through the admin panel connected to the
production API/database.
#   i t s a a t h i  
 