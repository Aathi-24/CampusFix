# CampusFix Deployment Guide

> **Deploying to Firebase?** See the dedicated step-by-step guide in [FIREBASE_DEPLOYMENT.md](FIREBASE_DEPLOYMENT.md) for deploying both the React frontend (Firebase Hosting) and Express API (Cloud Functions v2) together.

## 1. MongoDB Atlas Setup
1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user with read/write permissions.
3. Configure Network Access (allow Render outbound IPs or `0.0.0.0/0` for initial setup).
4. Copy the connection string for `MONGODB_URI`.

## 2. Backend Deployment (Render)
1. Create a new **Web Service** in Render pointing to the `backend` root directory.
2. Build Command: `npm install && npm run build`
3. Start Command: `npm start`
4. Configure Environment Variables:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<random-64-char-secret>`
   - `CLIENT_URL=https://<your-vercel-domain>.vercel.app`
   - `COOKIE_NAME=campusfix_token`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (recommended for persistent image uploads)
   - `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`
5. Run the seed script once via Render Shell: `npm run seed`.

## 3. Frontend Deployment (Vercel)
1. Import the repository in Vercel with Root Directory set to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output `dist`).
3. Add Environment Variable:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com/api`

## 4. Production Cookies & CORS
- Because Vercel and Render use different domains, the backend sets `sameSite: 'none'` and `secure: true` in production (`NODE_ENV=production`), and `cors` is explicitly configured with `origin: env.CLIENT_URL` and `credentials: true`.
- `app.set('trust proxy', 1)` is enabled in Express for Render's reverse proxy.
