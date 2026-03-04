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

- API: **https://localhost:7216**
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

### 2. Frontend (Next.js)

In a **second terminal**, from the repo root:

```bash
cd frontend
npm install
npm run dev
```

- App: **http://localhost:3000**
- The frontend is configured to call the API at `https://localhost:7216/api/v1` (see `frontend/src/config/api.ts`). CORS on the backend allows `http://localhost:3000`.

### Summary

| What        | URL                        |
|------------|----------------------------|
| Frontend   | http://localhost:3000      |
| API        | https://localhost:7216     |
| Swagger    | https://localhost:7216/swagger |

Start the backend first, then the frontend. Open http://localhost:3000 to use the site.
