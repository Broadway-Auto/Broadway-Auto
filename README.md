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

  **MongoDB database name (dev vs prod):** The Next.js app on **localhost:3000** does not choose the database; the **.NET API** does. When the API runs with **`ASPNETCORE_ENVIRONMENT=Development`** (default for `dotnet run` from this repo), **`Program.cs` forces `MongoDb:DatabaseName` to `VehicleInventoryDev`**, after user secrets are loaded, so local API work does not accidentally use the production database name from secrets. The **connection string** still comes from user secrets or **`MongoDb__ConnectionString`** (same Atlas cluster is fine; only the logical database name is forced).

  To point a **local** API at the **production** MongoDB database name, run the API with **`ASPNETCORE_ENVIRONMENT=Production`** (or Staging) for that session only—do not use Production against production data unless you intend to.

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
  4. **Roles:** Existing databases without a `role` field are migrated at startup so every admin is an **Owner** (full access, including inviting/removing admins). New invites default to **Admin** unless an Owner sets **Owner**. **Admins** can use the site and see the team/activity log; **Owners** can also change roles, set passwords, and remove admins. After upgrading the API, **sign out and sign in once** so your JWT includes the new claims.
  5. **Add more admins:** Owners can create admins from **Admin management** (or via API):
     ```bash
     curl -X POST http://localhost:5216/api/v1/auth/admin-users -H "Content-Type: application/json" -H "Authorization: Bearer OWNER_JWT" -d "{\"username\":\"another_admin\",\"password\":\"AtLeast8Chars\",\"role\":\"Admin\"}"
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

## Production (Cloudflare frontend + public API)

Overview: **Next.js** runs on **Cloudflare Workers** (`frontend`). The **.NET API** must run on a host with a public **HTTPS** URL (same repo: `backend/VehicleInventory`). The Worker proxies `/api/v1` and `/uploads` using **`BACKEND_ORIGIN`**.

### 1. Run the API in production

**Option A — Docker (any host: VPS, Azure Container Apps, etc.)**

From the **repo root**:

```bash
docker build -t broadway-api -f backend/VehicleInventory/Dockerfile backend/VehicleInventory
docker run -p 8080:8080 \
  -e ASPNETCORE_ENVIRONMENT=Production \
  -e MongoDb__ConnectionString="mongodb+srv://..." \
  -e Jwt__SecretKey="YOUR_LONG_RANDOM_SECRET_AT_LEAST_32_CHARS" \
  -e Cors__AllowedOrigins__0="https://www.yourdomain.com" \
  -e Cors__AllowedOrigins__1="https://yourdomain.com" \
  broadway-api
```

Put the container behind **HTTPS** (reverse proxy or your cloud’s TLS). The app listens on **port 8080** inside the container (`ASPNETCORE_URLS`).

**Option B — PaaS (Railway, Fly.io, Render, etc.)**

- Set the service **root directory** to `backend/VehicleInventory` (or deploy using the **Dockerfile** there).
- Map the service’s **public HTTPS URL** (e.g. `https://something.railway.app` or `https://api.yourdomain.com`).

**Option C — Self-hosted (VPS or machine you control)**

Same **Docker** image as Option A is a good default: build on the server (or CI), run the container bound to **localhost** (e.g. `-p 127.0.0.1:8080:8080`) so only your reverse proxy can reach it.

1. **TLS in front of the API** — Put **Caddy** or **nginx** on the host (or another edge) so **`https://api.yourdomain.com`** terminates TLS and **reverse-proxies** to `http://127.0.0.1:8080`. Use Let’s Encrypt (Caddy does this automatically with a real hostname).

2. **DNS** — In Cloudflare, add **`api`** as an **A** record to your server’s **public IPv4** (or **AAAA** for IPv6), or a **CNAME** to your dynamic-DNS hostname.  
   - If the record is **proxied** (orange cloud), use SSL mode **Full (strict)** and a **valid certificate on your origin** (Caddy/Let’s Encrypt is fine).  
   - **DNS only** (grey cloud) is simpler for a first setup: traffic goes straight to your server; keep the firewall tight (only 80/443 from the internet).

3. **Home / CGNAT / no inbound ports** — Use **[Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)** (`cloudflared`) on the machine running the API: expose local `http://127.0.0.1:8080` as **`https://api.yourdomain.com`** without opening router ports. Your Worker’s **`BACKEND_ORIGIN`** is still that public `https://api...` URL.

4. **Worker** — Set **`BACKEND_ORIGIN`** to that same **`https://api.yourdomain.com`** (the Worker only needs a URL it can reach over the internet; it does not care whether the origin is a VPS or a tunnel).

**Home + nginx (common setup):** Run the API on **`127.0.0.1:8080`** (Docker publish `127.0.0.1:8080:8080` or bind Kestrel locally). Add an nginx `server_name` for **`api.yourdomain.com`** that `proxy_pass`es to `http://127.0.0.1:8080`. You **must** set **`client_max_body_size 50m;`** (or higher) so multi-image uploads match the backend limit — see **`deploy/home-nginx-api.conf.example`**.

For **HTTPS without opening the router**, use **Cloudflare Tunnel** (`cloudflared`) on the home machine and point the public hostname at either **`http://127.0.0.1:80`** (this nginx vhost, if it listens on 80) or **`http://127.0.0.1:8080`** (API only; simpler, but you lose nginx-only tweaks). The Worker’s **`BACKEND_ORIGIN`** stays **`https://api.yourdomain.com`** either way.

**Required environment variables on the API** (names use `__` for nested config):

| Variable | Purpose |
|----------|---------|
| `MongoDb__ConnectionString` | MongoDB Atlas (or other) connection string |
| `Jwt__SecretKey` | Long random string (≥32 characters) |
| `Cors__AllowedOrigins__0`, `__1`, … | Your live site origins, e.g. `https://www.yourdomain.com` (needed if the browser calls the API directly; same-origin `/api/v1` via the Worker reduces this need) |
| `AdminSeed__SecretKey` | Only for the one-time seed-admin call; optional after admins exist |
| `ContactEmail__*` | As needed for contact form email (see `appsettings.json` keys) |

**MongoDB Atlas:** under **Network Access**, allow connections from your API host (many PaaS use dynamic egress—**0.0.0.0/0** is common for small APIs; tighten if you use a static egress IP).

**Smoke test:** open `https://YOUR_API_HOST/health` — you should see a healthy JSON response.

### 2. Point the Cloudflare Worker at the API

In **Workers & Pages** → your frontend worker → **Settings** → **Variables**:

- **`BACKEND_ORIGIN`** = your API base URL only, e.g. `https://api.yourdomain.com` (no path, no trailing slash).

Set this for **Production** (and **Preview** if you use branch previews and have a staging API).

### 3. DNS and domains (Cloudflare + Squarespace nameservers)

- **Website:** add your **custom domain** on the Worker (**Custom domains**). Ensure **DNS** in Cloudflare has the records the dashboard shows (often automatic if the zone is on Cloudflare).
- **API:** create **`api.yourdomain.com`** (or your chosen hostname) as a **CNAME** (or A/AAAA) to your API host’s target, **proxied or DNS-only** per your provider’s TLS docs.

### 4. Final checks

- Visit your **public site**; inventory and pages should load.
- **Admin login** and **image upload** exercise the proxy and JWT end-to-end.

---

## Vehicle images (stored in the database)

Vehicle images are stored in **MongoDB GridFS**, not on the server’s filesystem. That way they move with the database when you change machines or deploy elsewhere.

- **Bucket name:** `vehicleImages` (one bucket for all vehicle images).
- **Where to find them:** In the same database as your app (e.g. `VehicleInventoryDev`), look for the collections **`vehicleImages.files`** (metadata: filename, size, `metadata.contentType`, `_id`) and **`vehicleImages.chunks`** (binary data). The `_id` in `vehicleImages.files` is the id used in URLs like `/api/v1/images/{id}`.

- **New uploads** are saved to GridFS and get URLs like `/api/v1/images/{id}`. These are returned when you upload from the Create/Edit vehicle form.
- **Old vehicles** that still have `/uploads/vehicles/...` URLs point to files that no longer exist if you moved machines. The UI will show “No image” for those when the request 404s. To fix the data (optional): in MongoDB Compass, open your database and the `vehicles` collection, and for each document that has `imageUrls` pointing to `/uploads/...`, either set `imageUrls` to `[]` or replace them with new image IDs after re-uploading the photos. New uploads will always be stored in the DB.
