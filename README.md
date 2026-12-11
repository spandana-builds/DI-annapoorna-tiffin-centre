# Annapoorna Tiffin Centre — Office Lunch Ordering

A **small web application for office lunch boxes in Mysuru**, aligned with Digital Innovators sprint Brief 3. The fictional client prepares around 250 lunch boxes per day across **two kitchens**. Offices previously ordered over WhatsApp; this project gives offices a consistent **10:00 AM IST** cutoff and gives kitchens accurate, automatically calculated veg/non-veg production totals.

## Problem and proposed solution

| Problem from brief | Solution |
| --- | --- |
| Late office orders treated inconsistently | Server evaluates every order against the configured 10:00 AM Asia/Kolkata cutoff. At 10:00 and later, submissions are rejected (HTTP 422). |
| Manager manually counts WhatsApp messages | One saved order per office per service date; replacing the order before cutoff updates, rather than duplicates, the count. |
| Manager phones both kitchens with totals | Manager dashboard and kitchen-specific read-only dashboards show confirmed veg/non-veg quantities and office breakdowns. |
| 250 boxes/day maximum across two kitchens | A **hard 250-box capacity limit** per service date, enforced atomically in MongoDB. The system rejects any order that would exceed 250 (HTTP 409). |
| A wrong count affects ~15 boxes at ₹80 each | Illustrative cost exposure: 15 × ₹80 = ₹1,200 per error day. This is **not** measured savings. |

The manager dashboard shows the **combined capacity of 250 lunch boxes per service date** across Kitchen 1 and Kitchen 2. There is **no assumed 125-box limit per kitchen**. Orders that fit are accepted before 10:00 AM IST; an order that would exceed the total is rejected in full (HTTP 409, `CAPACITY_EXCEEDED` with available/confirmed/requested quantities). Edits replace the office's previous allocation, and decreasing a confirmed order frees capacity. A MongoDB transaction and per-day write lock serialize the check across simultaneous requests, including old orders recorded before this rule. This requires a MongoDB replica set (MongoDB Atlas is supported); standalone MongoDB servers do not support this multi-document transaction.

There is **no retail food menu, breakfast dish management, shopping cart, individual food checkout, payment, sales analytics, or delivery-tracking workflow**. The business orders **veg/non-veg lunch-box quantities**, not specific à-la-carte dishes.

## User roles

- **Office representative**: enters their **office name** during account registration (along with representative name, email, optional phone and password). The requested name is stored on their account and appears in the manager's **Offices → New office registrations** list. Only the manager can approve the registered name and assign Kitchen 1 or Kitchen 2. Representatives cannot place orders until assigned; after approval, they enter veg and non-veg quantities and may update the day's order before 10:00 AM IST. The legacy database value for this role is `customer`, solely to preserve existing accounts.
- **Manager/Admin**: assigns offices to Kitchen 1 or Kitchen 2; assigns kitchen staff; sees the daily totals and a searchable company-wise table (office name/contact, kitchen, confirmed/pending/unclassified/inactive status, veg and non-veg boxes, total, last submission/update time, and kitchen notes). Filters show any kitchen or offices still awaiting orders. Copies each kitchen's production summary or exports CSV. Dashboard refreshes every 10 seconds and on tab refocus.

The company table is derived from the registered office directory plus the **same confirmed MongoDB office-order report** used by kitchen production counts. A company without an accepted order appears as *Not ordered* with no quantities; it is never counted as zero accepted boxes or mistaken for a confirmed order. Retired/inactive offices are distinguished. Legacy boxes without a dietary split are marked *Needs classification*, and kitchen assignments for existing orders are taken from the saved order rather than a later directory reassignment.
- **Kitchen staff**: logs in to a read-only dashboard restricted to their assigned kitchen. Counts refresh every 15 seconds while visible; staff can manually refresh or copy their own production handoff.

## Example from the sprint brief

The automated backend integration test checks these exact orders:

| Office | Time IST | Veg | Non-veg | Result |
| --- | --- | ---: | ---: | --- |
| Hebbal software office | 09:12 | 40 | 20 | Accepted |
| Saraswathipuram bank branch | 09:58 | 15 | 0 | Accepted |
| Law college office | 10:04 | 0 | 10 | **Rejected** |
| Hospital admin | 08:40 | 30 | 0 | Accepted |

**Accepted total: 85 veg + 20 non-veg = 105 lunch boxes.** Sample test assignments place Hebbal and the bank in Kitchen 1 (75 boxes) and Hospital and Law College in Kitchen 2 (30 accepted boxes). Assignments are illustrative: the brief does not assign offices to kitchens.

A read-only example panel in the manager screen demonstrates this scenario without writing fictitious orders.

## Technology

- Frontend: React, Vite.
- Backend: Node.js 22, Express, Zod, JWT and bcryptjs.
- Database: MongoDB Atlas / Mongoose. `User`, `Office`, `OfficeOrder`, `Kitchen`, `Counter`, `DailyCapacityLock`.
- Testing: Vitest/Supertest with isolated in-memory MongoDB, Node frontend tests, GitHub Actions.

Existing Atlas records for legacy retail menus, carts and purchases are deliberately **not deleted** by the refactor. Those features' **source files and HTTP endpoints are removed** from the running app; old collections may still remain in the database until separately backed up and cleaned up.

## Setup

Requires Node 22 and a MongoDB database.

```sh
npm install --prefix server
npm install --prefix client
```

Copy `server/.env.example` to `server/.env` and supply your **private** `MONGODB_URI` (including the intended database), a random `JWT_SECRET`, and `CLIENT_ORIGIN=http://localhost:5173`. `BUSINESS_TIMEZONE=Asia/Kolkata` and `ORDER_CUTOFF_TIME=10:00` are the default business rules.

To provision an administrator in a fresh database, set `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (private, minimum eight characters) and then run:

```sh
npm run db:setup
npm run dev
```

The `db:setup` command creates **only the manager account** if missing; it does not seed restaurant menus or retail orders. Never commit `server/.env`. In production leave `SEED_ON_START=false` unless deliberately provisioning an admin with private credentials.

## Test and verify

```sh
npm test
npm run lint
npm run build
npm run verify --prefix server
```

Key tests verify registration/login, office assignments, veg/non-veg box validation, 9:59:59 acceptance, exactly 10:00 rejection, after-cutoff rejection, the **250-box combined maximum (including simultaneous requests)**, updating orders and releasing capacity, one order per office per date, kitchen-specific totals, kitchen staff authorization, the full sample scenario, and the absence of obsolete retail endpoints.

GitHub Actions workflow: `.github/workflows/backend.yml`. It runs tests, lint and build on pushes to `main` and `dev/backend-stabilization`. **GitHub Actions does not itself deploy the app.** The `render.yaml` configuration can trigger Render auto-deploy after checks pass when a connected service is set up; production deployment needs separate verification.

## API endpoints

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/offices/my`, `POST /api/offices/order` (office representative)
- `GET /api/admin/offices`, `POST /api/admin/offices`, `PUT /api/admin/offices/:id` (manager)
- `GET /api/admin/kitchens`, `GET /api/admin/kitchen-counts?date=YYYY-MM-DD` (manager)
- `GET /api/admin/kitchen-staff`, `POST /api/admin/kitchen-staff` (manager)
- `GET /api/kitchen/production?date=YYYY-MM-DD` (assigned kitchen staff)

Legacy retail `/api/menu`, `/api/cart`, `/api/orders` and retail `/api/admin/menu` routes are no longer mounted and return 404.

## Fresh MongoDB demo data and safe reset

The **new demo dataset** matches the current office-only application: one manager, two kitchen-staff accounts, seven registered Mysuru office representatives and **six confirmed office lunch orders totalling 250 boxes** (193 veg + 57 non-veg). The seventh office (Law College) has no confirmed order because its example timestamp is 10:04 AM IST and would be rejected.

| Assigned kitchen | Confirmed boxes | Veg | Non-veg |
| --- | ---: | ---: | ---: |
| Kitchen 1 | 135 | 103 | 32 |
| Kitchen 2 | 115 | 90 | 25 |
| **Total** | **250** | **193** | **57** |

This is a larger fictional demonstration dataset than the brief's **105 accepted boxes** sample, which remains covered separately by automated cutoff/kitchen-count tests. The demo contains Hebbal software office, Saraswathipuram bank, Hospital admin, Law college office (no accepted order), Vijayanagar technology office, Mysuru industrial office and University administration.

**To remove obsolete menu/cart/sales data and old demo accounts and insert new records, run the explicit reset in a dedicated non-production demo database only.** This is a **destructive reset of that entire selected demo database**, including users, so back up anything valuable first. It does not run automatically on startup and does not touch a live production database.

1. Point your local `server/.env` `MONGODB_URI` to a database named distinctly, e.g. `annapoorna_demo` (not your production `annapoorna` database). If using Atlas, create or select a separate development/staging database.
2. In the ignored `server/.env` set:

   ```dotenv
   NODE_ENV=development
   ALLOW_DEMO_RESET=true
   RESET_DATABASE_NAME=annapoorna_demo
   DEMO_SERVICE_DATE=2026-12-11
   DEMO_PASSWORD=your-private-demo-password
   ```

   The database name in `RESET_DATABASE_NAME` **must exactly match** the connected name and include `demo`, `dev`, `test` or `staging`. Production mode always blocks the reset; do not enable these flags on Render.
3. Run `npm run db:reset-demo --prefix server` from the project root. The script exports **every existing non-system collection** as a locally stored JSON snapshot under `server/backups/office-demo-reset-*/` **before deleting anything**, then recreates current collection indexes and seeds the new accounts, kitchens and accepted orders. Backups are gitignored and can contain private data—never commit or share them. The JSON backup is for recovery/reference and may need date/ObjectId conversion for restoration.
4. Start the app normally and sign in to the demo manager account `manager@annapoorna.demo`. Select the seeded service date in the manager dashboard. The reset creates new accounts using the `DEMO_PASSWORD` you configured. Use separate, private credentials for any production accounts.

The non-destructive alternative is `npm run seed:office-demo --prefix server` with `ALLOW_DEMO_SEED=true`, which inserts only missing demo accounts and orders, without deleting the old data.

**Important:** Editing GitHub code alone cannot access or reset your actual Atlas database. You must run the command from a machine securely configured for your intended *development* Atlas database. If an existing hosted database contains valuable data, do not use this reset command against it.

## Recover an existing admin account on Render

If the manager login returns **401 Invalid credentials** after you configured `SEED_ON_START=true`, the user may already exist with a different password. Normal admin seeding intentionally does **not** overwrite existing passwords.

For a one-time recovery, update these **private Render Environment** values (never commit them): `SEED_ON_START=true`, `SEED_ADMIN_EMAIL=admin@annapoorna.local`, `SEED_ADMIN_PASSWORD=<new unique private password of at least 12 characters>`, `SEED_ADMIN_RESET_PASSWORD=true`, and `SEED_ADMIN_RESET_CONFIRM_EMAIL=admin@annapoorna.local`. Keep the correct production `MONGODB_URI`. Redeploy, and check the logs for `Admin bootstrap: existing admin password recovered` (or `admin created` if absent). Then sign in with the **new** password. As soon as verified, set `SEED_ON_START=false`, `SEED_ADMIN_RESET_PASSWORD=false`, and **remove** `SEED_ADMIN_PASSWORD` and `SEED_ADMIN_RESET_CONFIRM_EMAIL` from Render. Redeploy once more. This operation preserves user ID, offices and orders; it refuses to convert a non-admin account. Never use a password shared in chat.

If the Render logs say `admin already exists; password unchanged`, the reset flags were not applied. If the log shows recovery but login remains 401, check Vercel's `VITE_API_URL` points to the same Render service and MongoDB database.

## Deployment from GitHub Actions (opt-in)

The workflow `.github/workflows/backend.yml` first runs backend and frontend lint, tests and frontend build. On a successful push to `main`, an optional `deploy` job triggers the Render backend and Vercel frontend deployment hooks. The deployment job is deliberately **disabled by default**, until both providers have been connected and configured.

To enable it securely:

1. In **Render service > Settings > Deploy Hook**, copy a deploy hook for the backend service connected to `main`.
2. In **Vercel project > Settings > Git > Deploy Hooks**, create a production deploy hook for the `main` branch.
3. In **GitHub repository > Settings > Secrets and variables > Actions > Secrets**, create `RENDER_DEPLOY_HOOK_URL` and `VERCEL_DEPLOY_HOOK_URL`, with the private URL values. Never paste URLs into committed files or logs.
4. In the corresponding **Variables** tab, set `ENABLE_ACTIONS_DEPLOY=true`.
5. Push to `main` or use workflow dispatch to run tests; the deployment job starts **only on push to main**, when the variable is enabled and both tests pass. Verify deployment health in the providers' dashboards.

If Render and Vercel already auto-deploy directly from GitHub, **disable their built-in push auto-deploys when enabling this Actions job**, to avoid duplicate deployments. Render's `render.yaml` currently uses `autoDeployTrigger: checksPass`; change that setting to `off` in your actual provider configuration when switching exclusively to Actions-driven deployments. A successful HTTP response from the deploy hook means the deploy was **requested**, not necessarily completed; verify the live application afterwards.

## Deployment

- **Render:** `render.yaml` configures Node 22, `server` root, `npm start`, `/api/health`, and the business timezone/cutoff. Set private `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`.
- **Vercel:** use `client` root, `npm run build`, `dist` output, and `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api`.
- Check that **both hosting services use the same updated repository and branch**. Previous Vercel/Render connections referenced a different repository (`spandana-builds/DI-annapoorna-tiffin-centre` on `main`). GitHub edits in `spandana-builds/annapoorna-tiffin-centre` on `dev/backend-stabilization` do not automatically change those hosted services.
- Before sprint submission, verify the live deployment, add `pitch.pdf`, review the repository's public visibility and secrets, and satisfy the deployment automation requirement.

## Sprint scope and limitations

The cutoff is enforced server-side on office orders in **Asia/Kolkata**. Kitchen reporting counts confirmed office orders, not individual dishes. Kitchens do not edit orders. Refreshing a dashboard fetches recent database data; it is not a push notification, SMS or WhatsApp integration. The application cannot guarantee that food waste is reduced until real operating results are measured.

## Visual design

The frontend uses real food photographs sourced from Wikimedia Commons rather than cartoon-style illustrations. The homepage hero shows a traditional Karnataka banana-leaf lunch, the office-order banner shows that same real meal, and the veg/non-veg quantity cards show distinct corresponding meal photographs. Photos are loaded from Wikimedia (an external image service, so network availability matters), and they illustrate cuisine rather than a guaranteed product menu. The manager and kitchen dashboards prioritize readable production data.

Photo sources and credits: [Lunch from Karnataka on a plantain leaf](https://commons.wikimedia.org/wiki/File:Lunch_from_Karnataka_on_a_plantain_leaf.jpg) by Pamri (public domain); [Karnataka Vegetarian Meal](https://commons.wikimedia.org/wiki/File:Karnataka_Vegetarian_Meal.jpg) by Kalesh (CC BY-SA 4.0); [South Indian Chicken curry](https://commons.wikimedia.org/wiki/File:South_Indian_Chicken_curry.jpg) by Bluemantis07 (CC BY 4.0). Images may be cropped by CSS to fit; credits and license links also appear in the website footer.
