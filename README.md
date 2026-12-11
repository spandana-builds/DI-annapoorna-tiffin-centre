# Annapoorna Tiffin Centre — Office Lunch Ordering

A **small web application for office lunch boxes in Mysuru**, aligned with Digital Innovators sprint Brief 3. The fictional client prepares around 250 lunch boxes per day across **two kitchens**. Offices previously ordered over WhatsApp; this project gives offices a consistent **10:00 AM IST** cutoff and gives kitchens accurate, automatically calculated veg/non-veg production totals.

## Problem and proposed solution

| Problem from brief | Solution |
| --- | --- |
| Late office orders treated inconsistently | Server evaluates every order against the configured 10:00 AM Asia/Kolkata cutoff. At 10:00 and later, submissions are rejected (HTTP 422). |
| Manager manually counts WhatsApp messages | One saved order per office per service date; replacing the order before cutoff updates, rather than duplicates, the count. |
| Manager phones both kitchens with totals | Manager dashboard and kitchen-specific read-only dashboards show confirmed veg/non-veg quantities and office breakdowns. |
| 250 lunch boxes/day, occasional incorrect count | A 250-box planning reference, reports and downloadable CSV; 250 is **not** an enforced capacity limit. |
| A wrong count affects ~15 boxes at ₹80 each | Illustrative cost exposure: 15 × ₹80 = ₹1,200 per error day. This is **not** measured savings. |

There is **no retail food menu, breakfast dish management, shopping cart, individual food checkout, payment, sales analytics, or delivery-tracking workflow**. The business orders **veg/non-veg lunch-box quantities**, not specific à-la-carte dishes.

## User roles

- **Office representative**: registers/signs in, is linked by the manager to one office and one kitchen, enters veg and non-veg box counts, and updates that day's order before 10:00 AM IST. The legacy database value for this role is `customer`, solely to preserve existing accounts.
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
- Database: MongoDB Atlas / Mongoose. `User`, `Office`, `OfficeOrder`, `Kitchen`, `Counter`.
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

Key tests verify registration/login, office assignments, veg/non-veg box validation, 9:59:59 acceptance, exactly 10:00 rejection, after-cutoff rejection, one order per office per date, kitchen-specific totals, kitchen staff authorization, the full sample scenario, and the absence of obsolete retail endpoints.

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

## Safe sample data (development/staging only)

`npm run seed:office-demo --prefix server` creates demo office, manager and kitchen staff accounts and the three accepted sample orders for the date in `DEMO_SERVICE_DATE`. Set `ALLOW_DEMO_SEED=true` and `DEMO_PASSWORD` in a **private non-production** `server/.env`; `NODE_ENV=production` blocks the seed. The script does not reset data or duplicate previously seeded orders and does not overwrite existing passwords.

Example identities: `manager@annapoorna.demo`, `hebbal.office@annapoorna.demo`, `saraswathipuram.bank@annapoorna.demo`, `lawcollege.office@annapoorna.demo`, `hospital.admin@annapoorna.demo`, `kitchen1@annapoorna.demo`, `kitchen2@annapoorna.demo`. Do not provision shared demo accounts on a public production app.

## Deployment

- **Render:** `render.yaml` configures Node 22, `server` root, `npm start`, `/api/health`, and the business timezone/cutoff. Set private `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`.
- **Vercel:** use `client` root, `npm run build`, `dist` output, and `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api`.
- Check that **both hosting services use the same updated repository and branch**. Previous Vercel/Render connections referenced a different repository (`spandana-builds/DI-annapoorna-tiffin-centre` on `main`). GitHub edits in `spandana-builds/annapoorna-tiffin-centre` on `dev/backend-stabilization` do not automatically change those hosted services.
- Before sprint submission, verify the live deployment, add `pitch.pdf`, review the repository's public visibility and secrets, and satisfy the deployment automation requirement.

## Sprint scope and limitations

The cutoff is enforced server-side on office orders in **Asia/Kolkata**. Kitchen reporting counts confirmed office orders, not individual dishes. Kitchens do not edit orders. Refreshing a dashboard fetches recent database data; it is not a push notification, SMS or WhatsApp integration. The application cannot guarantee that food waste is reduced until real operating results are measured.

## Visual design and photography
The frontend uses a responsive botanical-green and warm-cream lunch-service visual style. The public landing page displays a relevant Karnataka lunch photograph; the office order form uses distinct vegetarian and non-vegetarian quantity cards. Manager and kitchen production dashboards avoid decorative food photos so counts remain easy to read.

**Photo credit:** *Lunch from Karnataka on a plantain leaf* by **Pamri**, available on [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Lunch_from_Karnataka_on_a_plantain_leaf.jpg). The copyright holder dedicated the file to the public domain. The photograph is loaded from Wikimedia rather than stored in the repository; it is illustrative, not a promise of specific lunch-box contents. If external images are blocked, the browser may show the descriptive alternative text and themed background.
