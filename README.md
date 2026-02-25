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
- The backend uses **MongoDB**; connection settings are in `appsettings.json`. Ensure the database is reachable (e.g. MongoDB Atlas if using a cloud cluster).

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
