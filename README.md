# coffee_commerce_backend

Express + MongoDB API for the Naulomatic coffee commerce store.

## Local setup

```bash
cp .env.example .env
npm install
npm run seed
npm run dev
```

API listens on `http://localhost:4100`.

### Seed

`npm run seed` will:

1. Copy every file from `seed-assets/` into `uploads/` (product photos, hub images, hero video/poster)
2. Reset the database collections
3. Insert categories, products, homepage, recipes, journal, coupons, sample orders, users, and a Media library entry for each image

Demo accounts after seeding:

- `admin@naulomatic.example` / `NaulomaticAdmin!23`
- `customer@naulomatic.example` / `NaulomaticHome!23`

## Deploy on Render

1. Create a **Web Service** from this repo (or use `render.yaml`).
2. Add a MongoDB database (Render MongoDB or MongoDB Atlas) and set `MONGO_URI`.
3. Set environment variables:

| Variable | Example |
| --- | --- |
| `MONGO_URI` | your Atlas / Render connection string |
| `JWT_SECRET` | long random string |
| `CLIENT_ORIGIN` | `https://your-app.vercel.app` (comma-separate if you have preview URLs) |
| `NODE_ENV` | `production` |

4. After the first deploy, open the Render **Shell** and run:

```bash
npm run seed
```

That copies images into `uploads/` and fills the database. Re-run only when you want a full reset.

5. Confirm health: `https://your-api.onrender.com/api/health`

## Notes

- Product/category content in the DB uses `/images/...` paths served by the Vercel frontend `public/` folder.
- Homepage hero video/poster use `/uploads/...` served by this API after seeding.
- Uploaded admin media also lands in `uploads/`. On Render’s free disk this is ephemeral — re-seed or re-upload after a wipe.
