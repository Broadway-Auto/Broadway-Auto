# Broadway-Auto
Broadway Auto Website

## Running the project

You need to run both the **backend** (API) and **frontend** (Next.js) and have the API running before using the app in the browser.

### 1. Backend (API)

From the repo root:

```bash
cd backend/VehicleInventory
dotnet restore
dotnet run
```

Use **`dotnet run`** (not `dotnet run dev`). Plain `dotnet run` uses the default launch profile so the API runs correctly with CORS and the expected URLs.

- API: **http://localhost:5216** (and https://localhost:7216)
- Swagger UI: **https://localhost:7216/swagger**
- The backend uses **MongoDB**; connection settings are in `appsettings.json`. The connection string is **not** stored in the repo (it’s empty there). You must provide it via **User Secrets** (recommended for local dev) or an **environment variable**.

  **Set the MongoDB connection string (one-time per machine):**

  1. From the repo root: `cd backend/VehicleInventory`
  2. Run (replace with your real Atlas connection string):
     ```bash
     dotnet user-secrets set "MongoDb:ConnectionString" "mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/"
     ```
  3. Get the connection string from [MongoDB Atlas](https://cloud.mongodb.com/) → your cluster → **Connect** → **Drivers** (or Compass), and ensure your Atlas **Network Access** allows this machine’s IP.

  **Optional (e.g. for production or CI):** set the environment variable `MongoDb__ConnectionString` instead of (or to override) user secrets. The app will fail at startup with “MongoDB settings are not properly configured” until a non-empty connection string is provided.

  **If you use MongoDB Atlas:** you may need to **allow this machine’s IP** so the backend can connect. In the [Atlas Console](https://cloud.mongodb.com/) → your project → **Network Access** → **Add IP Address**, add your current IP (or “Allow Access from Anywhere” `0.0.0.0/0` for development only). If the backend can’t reach Atlas, you’ll see connection errors or empty/error responses when loading inventory.

  **Admin login (add / edit / delete vehicles):** Admins are stored in MongoDB and can log in from anywhere with username and password. Browsing is public; only authenticated admins can create, update, or delete vehicles and upload images.

  1. **JWT secret** (min 32 characters; use a long random string):
     ```bash
     dotnet user-secrets set "Jwt:SecretKey" "YOUR_LONG_SECRET_KEY_AT_LEAST_32_CHARS"
     ```
  2. **Seed the first admin** (only when there are no admins yet). Set a one-time secret, then call the seed endpoint:
     ```bash
     dotnet user-secrets set "AdminSeed:SecretKey" "a-secret-only-you-know"
     ```
     With the backend running:
     ```bash
     curl -X POST http://localhost:5216/api/v1/auth/seed-admin -H "Content-Type: application/json" -d "{\"secretKey\":\"a-secret-only-you-know\",\"username\":\"admin\",\"password\":\"YourSecurePassword\"}"
     ```
  3. **Log in** in the app via **Admin** in the nav using that username and password. After login you’ll see **Add Vehicle**, **Edit**, and **Delete** on vehicle pages.
  4. **Add more admins:** Any logged-in admin can create another admin (e.g. from the **Admin** page after logging in, or via API):
     ```bash
     curl -X POST http://localhost:5216/api/v1/auth/admin-users -H "Content-Type: application/json" -H "Authorization: Bearer YOUR_JWT_TOKEN" -d "{\"username\":\"another_admin\",\"password\":\"AtLeast8Chars\"}"
     ```
     New admins can log in from any device or location with their username and password.

### 2. Frontend (Next.js)

In a **second terminal**, from the repo root:

```bash
cd frontend
npm install
npm run dev
```

- App: **http://localhost:3000**
- Use **`npm run dev`** for the Next.js dev server (hot reload). The frontend calls the API at **http://localhost:5216** when `NEXT_PUBLIC_API_BASE_URL` is set in `frontend/.env.local` (see `.env.local.example`); otherwise it uses the same-origin proxy at `/api/v1`. CORS on the backend allows `http://localhost:3000`.

### Summary

| What        | URL                        |
|------------|----------------------------|
| Frontend   | http://localhost:3000      |
| API        | http://localhost:5216      |
| Swagger    | http://localhost:5216/swagger (or https://localhost:7216/swagger) |

Start the backend first, then the frontend. Open http://localhost:3000 to use the site.

---

## Vehicle images (stored in the database)

Vehicle images are stored in **MongoDB GridFS**, not on the server’s filesystem. That way they move with the database when you change machines or deploy elsewhere.

- **Bucket name:** `vehicleImages` (one bucket for all vehicle images).
- **Where to find them:** In the same database as your app (e.g. `VehicleInventoryDev`), look for the collections **`vehicleImages.files`** (metadata: filename, size, `metadata.contentType`, `_id`) and **`vehicleImages.chunks`** (binary data). The `_id` in `vehicleImages.files` is the id used in URLs like `/api/v1/images/{id}`.

- **New uploads** are saved to GridFS and get URLs like `/api/v1/images/{id}`. These are returned when you upload from the Create/Edit vehicle form.
- **Old vehicles** that still have `/uploads/vehicles/...` URLs point to files that no longer exist if you moved machines. The UI will show “No image” for those when the request 404s. To fix the data (optional): in MongoDB Compass, open your database and the `vehicles` collection, and for each document that has `imageUrls` pointing to `/uploads/...`, either set `imageUrls` to `[]` or replace them with new image IDs after re-uploading the photos. New uploads will always be stored in the DB.
