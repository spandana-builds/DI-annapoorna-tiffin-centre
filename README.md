# Annapoorna Tiffin Centre — Office Lunch Ordering

A **small web application for office lunch boxes in Mysuru**, built for Digital Innovators sprint Brief 3 (Code & DevOps). The fictional client prepares around **250 lunch boxes per day across two kitchens**. This application replaces inconsistent WhatsApp-based ordering with a firm **10:00 AM IST cutoff** and automatically calculated kitchen-wise veg/non-veg production totals.


## Project links

- **Live application:** https://di-annapoorna-tiffin-centre-five.vercel.app/
- **GitHub repository:** https://github.com/spandana-builds/DI-annapoorna-tiffin-centre
- **GitHub Actions:** https://github.com/spandana-builds/DI-annapoorna-tiffin-centre/actions
- **Pitch PDF:** Add `pitch.pdf` to the repository root, then link it here as [pitch.pdf](./pitch.pdf).

## Problem and solution

| Problem from brief | Application response |
| --- | --- |
| Late office orders were treated inconsistently | Server checks each order against the 10:00 AM Asia/Kolkata cutoff. At 10:00 and later, submissions are rejected (HTTP 422). |
| Manager manually counted WhatsApp messages | One saved order per office per service date; updating an order before cutoff replaces the previous quantities rather than duplicating them. |
| Manager phoned both kitchens with totals | Manager and kitchen-specific read-only dashboards show confirmed veg/non-veg quantities and office breakdowns. |
| 250 lunch boxes/day across two kitchens | A hard combined 250-box capacity limit per service date, enforced atomically in MongoDB. Orders that exceed the remaining capacity are rejected (HTTP 409). |
| Incorrect counts affect around 15 boxes at ₹80 each | Illustrative exposure is 15 × ₹80 = ₹1,200 per error day. This is not measured savings. |

The 250-box limit is shared across both kitchens; there is no assumed 125-box limit per kitchen. Edits replace the office's previous allocation, and reducing an order releases capacity. A MongoDB transaction and per-day write lock serialize capacity checks, including simultaneous requests. This requires a MongoDB replica set (MongoDB Atlas is supported); standalone MongoDB does not support this multi-document transaction.

This is an **office lunch-box ordering** application. It does not provide a retail food menu, breakfast dish management, shopping cart, individual dish checkout, payments, sales analytics or delivery tracking.

## Jain lunch boxes

Jain is a separate meal category (`jainCount`) alongside veg and non-veg. All three share the same daily capacity and cutoff. Existing orders without Jain quantities are treated as zero Jain boxes. Kitchen reports and CSV exports include Jain counts.

## User roles and workflow

1. An office representative registers with office name, representative name, email, optional phone and password.
2. The manager reviews the request, approves the office and assigns Kitchen 1 or Kitchen 2.
3. The representative can then submit veg and non-veg quantities and update the day's order before 10:00 AM IST.
4. The backend validates the cutoff and shared daily capacity before saving the order.
5. The manager sees combined totals; kitchen staff see read-only production data for their assigned kitchen.

**Office representative:** The requested office name is stored at registration and appears in the manager's **Offices → New office registrations** list. Representatives cannot order until the manager approves and assigns a kitchen. The legacy database role value is `customer`, retained for existing accounts.

**Manager/Admin:** Assigns offices and kitchen staff; sees daily totals and a searchable office table with contact, kitchen, order status, veg/non-veg quantities, totals and last submission/update time. The manager can filter by kitchen, copy production summaries and export CSV. The dashboard refreshes every 10 seconds and on tab refocus.

**Kitchen staff:** Have read-only access restricted to their assigned kitchen. Counts refresh every 15 seconds while visible; staff can manually refresh or copy their production handoff.

The office directory and kitchen reports use the same confirmed MongoDB office-order report. Offices without an accepted order appear as **Not ordered**, not as a confirmed zero-quantity order. Retired offices and legacy orders needing dietary classification are distinguished.

## Example from the sprint brief

The automated backend integration test checks these exact sample orders:

| Office | Time IST | Veg | Non-veg | Result |
| --- | --- | ---: | ---: | --- |
| Hebbal software office | 09:12 | 40 | 20 | Accepted |
| Saraswathipuram bank branch | 09:58 | 15 | 0 | Accepted |
| Law college office | 10:04 | 0 | 10 | **Rejected** |
| Hospital admin | 08:40 | 30 | 0 | Accepted |

**Accepted total: 85 veg + 20 non-veg = 105 lunch boxes.**

The sample test assigns Hebbal and the bank to Kitchen 1 (75 boxes), and Hospital and Law College to Kitchen 2 (30 accepted boxes). These assignments are illustrative; the brief does not assign offices to kitchens. A read-only example panel in the manager screen demonstrates this scenario without writing fictitious orders.

## Technology

- **Frontend:** React, Vite.
- **Backend:** Node.js 22, Express, Zod, JWT and bcryptjs.
- **Database:** MongoDB Atlas / Mongoose.
- **Collections/models:** User, Office, OfficeOrder, Kitchen, Counter and DailyCapacityLock.
- **Testing:** Vitest/Supertest with isolated in-memory MongoDB, Node frontend tests and GitHub Actions.
- **Hosting:** Vercel frontend; Render backend configuration is provided in `render.yaml`.

## Setup

Requires Node.js 22 and a MongoDB replica-set database (MongoDB Atlas is supported).

```sh
npm install --prefix server
npm install --prefix client
```

Copy `server/.env.example` to `server/.env` and supply a private `MONGODB_URI` (including the intended database), a random `JWT_SECRET`, and `CLIENT_ORIGIN=http://localhost:5173`. Business defaults are `BUSINESS_TIMEZONE=Asia/Kolkata` and `ORDER_CUTOFF_TIME=10:00`.

To provision an administrator in a fresh database, set private `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (minimum eight characters), then run:

```sh
npm run db:setup
npm run dev
```

The `db:setup` command creates only the manager account if missing; it does not seed restaurant menus or retail orders. Never commit `server/.env`. In production, leave `SEED_ON_START=false` unless deliberately provisioning an administrator with private credentials.

## Test and verify

```sh
npm test
npm run lint
npm run build
npm run verify --prefix server
```

Key tests cover registration/login, office assignments, veg/non-veg validation, 09:59:59 acceptance, exactly 10:00 rejection, after-cutoff rejection, the combined 250-box maximum (including simultaneous requests), order updates and capacity release, one order per office per date, kitchen-specific totals, kitchen staff authorization, the complete sample scenario and removal of obsolete retail endpoints.

## GitHub Actions and deployment automation

Workflow: `.github/workflows/backend.yml`.

On pushes and pull requests targeting `main`, the workflow runs:
- Backend dependency installation, lint and tests.
- Frontend dependency installation, lint, tests and production build.

An optional deployment job is **disabled by default**. On a successful push to `main`, it can trigger Render and Vercel deploy hooks when `ENABLE_ACTIONS_DEPLOY=true` and both `RENDER_DEPLOY_HOOK_URL` and `VERCEL_DEPLOY_HOOK_URL` secrets are configured. GitHub Actions does not deploy unless this opt-in configuration is enabled. A successful deploy-hook response means deployment was requested; verify the live app separately.

To enable the optional job:
1. Create a Render deploy hook for the backend service connected to `main`.
2. Create a Vercel production deploy hook for the `main` branch.
3. Add `RENDER_DEPLOY_HOOK_URL` and `VERCEL_DEPLOY_HOOK_URL` as GitHub Actions secrets.
4. Set the Actions repository variable `ENABLE_ACTIONS_DEPLOY=true`.
5. Verify the resulting deployments in Render and Vercel. Avoid duplicate deployments if provider-side auto-deploy is also enabled.

## Deployment configuration

- **Vercel frontend:** set the project root to `client`, build command to `npm run build`, output directory to `dist`, and `VITE_API_URL` to the Render API URL ending in `/api`.
- **Render backend:** `render.yaml` configures Node 22, the `server` root, `npm start`, health check `/api/health`, and the business timezone/cutoff. Set private `MONGODB_URI`, `JWT_SECRET` and `CLIENT_ORIGIN`.
- Ensure both hosting services use this repository and the intended branch. Confirm the live version after deployment.

**Live application:** [Open Annapoorna Tiffin Centre](https://di-annapoorna-tiffin-centre-five.vercel.app/)

## API endpoints

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/offices/my`, `POST /api/offices/order` (office representative)
- `GET /api/admin/offices`, `POST /api/admin/offices`, `PUT /api/admin/offices/:id` (manager)
- `GET /api/admin/kitchens`, `GET /api/admin/kitchen-counts?date=YYYY-MM-DD` (manager)
- `GET /api/admin/kitchen-staff`, `POST /api/admin/kitchen-staff` (manager)
- `GET /api/kitchen/production?date=YYYY-MM-DD` (assigned kitchen staff)

Legacy retail `/api/menu`, `/api/cart`, `/api/orders` and retail `/api/admin/menu` routes are not mounted and return 404.

## Demo data and safe reset

The current office-only demo dataset is designed for a dedicated non-production demo database: one manager, two kitchen staff accounts, seven registered Mysuru office representatives and six confirmed lunch orders totalling 250 boxes (193 veg + 57 non-veg). The seventh office (Law College) has no confirmed order because its example time is 10:04 AM IST and would be rejected.

| Assigned kitchen | Confirmed boxes | Veg | Non-veg |
| --- | ---: | ---: | ---: |
| Kitchen 1 | 135 | 103 | 32 |
| Kitchen 2 | 115 | 90 | 25 |
| **Total** | **250** | **193** | **57** |

This larger fictional demo dataset is separate from the brief's 105-box sample, which is covered by automated tests.

**Destructive reset warning:** `npm run db:reset-demo --prefix server` deletes and recreates the selected demo database after exporting existing non-system collections to local JSON backups. Use it only against a clearly separate development/staging database, never production. It requires explicit reset flags in `server/.env`; read the script and current setup notes before running. Backups may contain private data and must never be committed. The non-destructive alternative is `npm run seed:office-demo --prefix server` with `ALLOW_DEMO_SEED=true`.

Editing GitHub code does not reset or modify the hosted MongoDB Atlas database. Database maintenance must be run separately and securely against the intended database.

## Security

- JWT-based authentication and role-based access control.
- Password hashing with bcryptjs.
- Server-side validation and protected manager endpoints.
- Kitchen-specific data authorization.
- Environment-based secrets; do not commit credentials or deploy-hook URLs.

## Scope and limitations

The cutoff is enforced server-side for office orders in **Asia/Kolkata**. Kitchen reporting counts confirmed lunch-box orders, not individual dishes. Kitchen staff cannot edit orders. Dashboard refreshes fetch current database data; they are not push notifications, SMS or WhatsApp integrations. The system cannot guarantee reduced food waste until real operating results are measured.

## Sprint deliverables

- Live web application: https://di-annapoorna-tiffin-centre-five.vercel.app/
- Frontend and backend source code.
- Automated tests.
- GitHub Actions workflow.
- Project documentation.
- Add the 3-slide pitch file as `pitch.pdf` in the repository root to complete the PDF deliverable.

## Acknowledgement

Developed for the **Digital Innovators Summer AI Internship 2027**, Brief 3: **Annapoorna Tiffin Centre — Lunch Orders and Kitchen Counts** (Code and DevOps).
