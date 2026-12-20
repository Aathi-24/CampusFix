# CampusFix Deployment Guide (Single-Service Render)

CampusFix is configured to deploy **both the React frontend and the Express + MongoDB backend together as a single Render Web Service** (works on Render's **Free** tier).

Because both run on the same origin (`https://<your-service>.onrender.com`):
- API requests use `/api` (no cross-origin CORS issues).
- Authentication cookies use first-party `HttpOnly; Secure; SameSite=Lax` cookies (works reliably across Chrome, Safari, and Edge).

---

## 1. Set Up MongoDB Atlas (Free M0)

1. Create a free **M0 cluster** at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and note the username and password.
3. Under **Network Access**, add `0.0.0.0/0` so Render can connect.
4. Copy your connection string (`MONGODB_URI`).

---

## 2. Deploy on Render (Option A — Blueprint via `render.yaml`)

1. Push your `CampusFix` repository to GitHub (verify `.env` files are not committed).
2. In [Render](https://render.com/), click **New → Blueprint**.
3. Connect your GitHub repository — Render will detect `render.yaml` automatically.
4. Fill in the prompted environment variables:
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `CLIENT_URL`: Your Render URL once assigned (e.g. `https://campusfix.onrender.com`)
   - `SEED_ADMIN_EMAIL`: Admin email
   - `SEED_ADMIN_PASSWORD`: Strong admin password
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` *(optional, recommended for permanent image uploads)*
5. Click **Apply** to build and launch the service.

---

## 3. Deploy on Render (Option B — Manual Web Service)

1. In [Render](https://render.com/), click **New → Web Service** and connect your GitHub repo.
2. Configure:
   - **Root Directory**: *(leave blank — repo root)*
   - **Runtime**: Node
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
   - **Health Check Path**: `/api/health`
3. Add Environment Variables:
   ```env
   NODE_ENV=production
   PORT=10000
   MONGODB_URI=<your-atlas-connection-string>
   JWT_SECRET=<long-random-secret-at-least-32-chars>
   JWT_EXPIRES_IN=7d
   CLIENT_URL=https://<your-render-service>.onrender.com
   COOKIE_NAME=campusfix_token
   COOKIE_SAMESITE=lax
   VITE_API_URL=/api
   CLOUDINARY_CLOUD_NAME=<optional>
   CLOUDINARY_API_KEY=<optional>
   CLOUDINARY_API_SECRET=<optional>
   SEED_ADMIN_NAME=CampusFix Admin
   SEED_ADMIN_EMAIL=admin@campusfix.edu
   SEED_ADMIN_PASSWORD=<strong-admin-password>
   ```
4. Click **Create Web Service**.

---

## 4. Seed the Initial Admin Account

Once deployed, run the seed script once either:
- From Render **Shell** tab: `npm run seed`
- Or locally (with `backend/.env` pointing to your Atlas `MONGODB_URI`): `cd backend && npm run seed`

---

## 5. Verify the Deployment

1. Open `https://<your-render-service>.onrender.com/api/health` → confirm `{ "success": true, "message": "CampusFix API is healthy" }`.
2. Open `https://<your-render-service>.onrender.com` → confirm the login page loads.
3. Log in with your seeded admin account (or register a student account), refresh the browser, and confirm the session persists.
4. Submit a test complaint and confirm it persists in MongoDB Atlas.

> [!NOTE]
> - On Render's **Free** tier, the service spins down after inactivity; the first request after idle time may take ~30–50 seconds.
> - Render's local filesystem is ephemeral. Configure **Cloudinary** environment variables if you need uploaded images to survive redeploys/restarts.
