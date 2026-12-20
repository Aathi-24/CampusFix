# Step-by-Step Firebase Deployment Guide for CampusFix

This guide deploys **both** the React frontend (via **Firebase Hosting**) and the Express + MongoDB backend (via **Cloud Functions v2 for Firebase**) under a **single origin** (`https://<your-project-id>.web.app`).

> [!IMPORTANT]
> **Two key Firebase requirements:**
> 1. **Blaze (pay-as-you-go) Plan** is required to deploy Cloud Functions v2 (there is still a generous free tier for low traffic).
> 2. **Cookie Name (`__session`)**: Firebase Hosting strips all cookies except `__session` before forwarding `/api/**` requests to Cloud Functions. You **must** set `COOKIE_NAME=__session` in production on Firebase.

---

## Prerequisites

1. A Google/Firebase account and a MongoDB Atlas cluster (with network access allowing `0.0.0.0/0` so Cloud Functions can connect).
2. A **Cloudinary** account (recommended for persistent image uploads, since Cloud Functions storage `/tmp` is ephemeral).
3. Node.js 20 or 22 installed locally.

---

## Step 1: Install Firebase CLI and Log In

```bash
npm install -g firebase-tools
firebase login
```

---

## Step 2: Create a Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** and give it a name (e.g., `campusfix-app`).
3. Upgrade the project to the **Blaze (pay-as-you-go)** plan under **Usage and billing → Details & settings**.
4. Copy your **Project ID** from **Project settings**.

---

## Step 3: Link Your Local Repository to the Project

From the project root (`CampusFix/` — the folder containing `firebase.json`):

```bash
cp .firebaserc.example .firebaserc
```

Edit `.firebaserc` and replace `your-firebase-project-id` with your actual Firebase Project ID:

```json
{
  "projects": {
    "default": "your-actual-project-id"
  }
}
```

Or run `firebase use --add` and select your project from the list.

---

## Step 4: Configure Environment Variables

### Backend (`backend/.env`)

Firebase Functions v2 automatically loads `backend/.env` during deployment (or you can use Firebase Secret Manager for extra security). Create `backend/.env` (never commit this file to Git):

```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/campusfix?retryWrites=true&w=majority
JWT_SECRET=<generate-a-long-random-string-at-least-32-chars>
JWT_EXPIRES_IN=7d
CLIENT_URL=https://<your-project-id>.web.app,https://<your-project-id>.firebaseapp.com
COOKIE_NAME=__session
COOKIE_SAMESITE=lax

CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>

SEED_ADMIN_NAME=CampusFix Admin
SEED_ADMIN_EMAIL=admin@campusfix.edu
SEED_ADMIN_PASSWORD=<strong-admin-password>
```

> [!TIP]
> Generate a strong `JWT_SECRET` in PowerShell or bash:
> `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### Frontend (`frontend/.env.production`)

Because `firebase.json` rewrites `/api/**` and `/uploads/**` directly to the Cloud Function on the same domain, set:

```bash
cp frontend/.env.production.example frontend/.env.production
```

This sets:
```env
VITE_API_URL=/api
```

---

## Step 5: Seed the Initial Admin Account in MongoDB Atlas

Run the seed script once locally (pointing at your Atlas `MONGODB_URI` in `backend/.env`):

```bash
cd backend
npm install
npm run seed
cd ..
```

---

## Step 6: Build Both Frontend and Backend

From the `CampusFix/` root folder:

```bash
cd frontend && npm install && npm run build
cd ../backend && npm run build
cd ..
```

---

## Step 7: Deploy to Firebase

From the `CampusFix/` root folder:

```bash
firebase deploy
```

Or deploy separately if needed:

```bash
firebase deploy --only functions
firebase deploy --only hosting
```

---

## Step 8: Verify the Deployment

1. Open `https://<your-project-id>.web.app/api/health` — you should see:
   ```json
   { "success": true, "message": "CampusFix API is healthy", ... }
   ```
2. Open `https://<your-project-id>.web.app` — the CampusFix login page should load.
3. Sign in with your seeded admin account (or register a student account), refresh the browser, and confirm the session persists (verifies `__session` cookie forwarding).
4. Submit a test complaint with an image (verifies MongoDB Atlas persistence and Cloudinary upload).
5. If anything fails, inspect Cloud Functions logs with:
   ```bash
   firebase functions:log
   ```

---

## Notes & Troubleshooting

- **Cookie not persisting after refresh?** Make sure `COOKIE_NAME=__session` and `COOKIE_SAMESITE=lax` in `backend/.env`, then redeploy functions (`firebase deploy --only functions`).
- **CORS errors?** Confirm both `https://<project-id>.web.app` and `https://<project-id>.firebaseapp.com` are listed in `CLIENT_URL` (comma-separated, no trailing slashes).
- **MongoDB connection timeout?** Confirm MongoDB Atlas → Network Access allows `0.0.0.0/0` (or Google Cloud outbound IP ranges).
- **Images disappearing?** Without Cloudinary configured, uploads are written to `/tmp/uploads`, which is wiped when Cloud Functions scale down. Configure Cloudinary credentials in `backend/.env` for permanent storage.
- **Note on `backend/package.json`**: `"main"` points to `dist/firebase.js` for Cloud Functions discovery, while `"start"` still runs `node dist/server.js` for local/Render standalone hosting.
