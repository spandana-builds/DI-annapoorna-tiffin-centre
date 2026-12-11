# Annapoorna Tiffin Centre

React/Vite customer and admin UI, Express API on Node.js 22, MongoDB Atlas with Mongoose, JWT and bcryptjs.

## Existing features
Registration, login, menu, cart, checkout, order history, admin menu/order management, sales summaries, and a backend-enforced 10:00 AM Asia/Kolkata cutoff. The REST endpoints, response structure, numeric IDs and frontend are preserved. Atomic MongoDB transactions consume the cart and create one order; unique checkout and order keys prevent duplicate orders.

**Office and kitchen operations:** Office accounts and two kitchen assignments are now implemented separately from retail orders. Office orders update one unique daily record per office before 10:00 AM IST, and admin kitchen counts are derived from confirmed office orders.

## MongoDB Atlas
Create a MongoDB Atlas project and cluster, make a database user with a long unique password, and allow the IPs used by your applications under Network Access. Use the Atlas driver connection URI including the database name as `MONGODB_URI` in `server/.env` (copy `server/.env.example`). The URI is secret: do not add it to the repo. Atlas replica sets support MongoDB transactions; standalone MongoDB does not.

Set `JWT_SECRET` to a random secret (example generation: `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`). Set unique `SEED_ADMIN_PASSWORD` and `SEED_CUSTOMER_PASSWORD` to run seeding; do not use demo passwords for production.

```bash
npm install --prefix server
npm install --prefix client
npm run db:setup
npm run dev
```
API: http://localhost:4000/api/health; frontend: http://localhost:5173.
The seed command is idempotent for menu items and demo accounts. Existing MySQL data is **not automatically migrated**; export/import real records separately if necessary.

## Endpoints
`/api/health`, `/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/menu`, `/api/menu/:id`, `/api/cart`, `/api/cart/items`, `/api/cart/items/:menuItemId`, `/api/orders/window`, `/api/orders/checkout`, `/api/orders`, `/api/orders/:id`, `/api/admin/stats`, `/api/admin/menu`, `/api/admin/menu/:id`, `/api/admin/orders`, `/api/admin/orders/:id`, `/api/admin/customers/:id/orders`, `/api/offices/my`, `/api/offices/order`, `/api/admin/offices`, `/api/admin/offices/:id`, `/api/admin/kitchens`, `/api/admin/kitchen-counts?date=YYYY-MM-DD`.
Protected endpoints require bearer JWTs; admin endpoints require admin role.

## Tests
```bash
npm test
npm run lint
npm run build
```
The integration test suite launches a disposable MongoDB in-memory replica set with transaction support. It requires network access for the MongoDB binary download. GitHub Actions uses Node 22.

## Render
Use `render.yaml` or create a Node web service with root `server`, build `npm install` and start `npm start`. Set private environment variables `MONGODB_URI`, `JWT_SECRET` and `CLIENT_ORIGIN` (the deployed Vercel domain). Permit Render's outbound IPs in Atlas Network Access, or configure appropriate secure connectivity. Keep `SEED_ON_START=false` except controlled first initialization.

## Vercel
Import the repo, use root directory `client`, Vite build `npm run build`, output `dist`, and set `VITE_API_URL=https://YOUR-RENDER-URL/api`. The SPA rewrite is in `client/vercel.json`. Do not expose database or JWT secrets to the frontend.

No production deployment or historical SQL data transfer has been verified.

## Dish photos
The menu displays Wikimedia Commons photographs for all 16 seeded dishes, including existing database entries whose image URLs still point to old /food/*.svg placeholders. Administrator-specified HTTPS photo URLs take priority. If a remote image cannot load, the card displays a fallback.

To also save photo URLs into **existing MongoDB Atlas menu records** (without deleting accounts, orders or prices), run:
```sh
npm run menu:photos --prefix server
```
This command only replaces old /food/ paths or missing image URLs. New seed entries still work because the frontend maps known dish names.

**Photo attribution:** Each linked Wikimedia Commons file page identifies its photographer and its applicable license. Follow those license terms, including attribution and share-alike requirements where applicable. Photos remain hosted on Wikimedia Commons; a third-party image service may throttle or change availability.

- Idli (4 pcs): [Idli (South Indian dish).jpg](https://commons.wikimedia.org/wiki/File:Idli_(South_Indian_dish).jpg)
- Medu Vada (2 pcs): [Medhu Vadai & Coconut Chutney.jpg](https://commons.wikimedia.org/wiki/File:Medhu_Vadai_%26_Coconut_Chutney.jpg)
- Masala Dosa: [MasalaDosa.jpg](https://commons.wikimedia.org/wiki/File:MasalaDosa.jpg)
- Plain Dosa: [Dosa (Plain).jpg](https://commons.wikimedia.org/wiki/File:Dosa_(Plain).jpg)
- Set Dosa: [Set Dosa, Mysore, Karnataka.jpg](https://commons.wikimedia.org/wiki/File:Set_Dosa%2C_Mysore%2C_Karnataka.jpg)
- Rava Idli: [Rava Idli.jpg](https://commons.wikimedia.org/wiki/File:Rava_Idli.jpg)
- Pongal: [Venpongal.jpg](https://commons.wikimedia.org/wiki/File:Venpongal.jpg)
- Upma: [Upma South India.JPG](https://commons.wikimedia.org/wiki/File:Upma_South_India.JPG)
- Chow Chow Bath: [Chow chow bath ( khara bath & kesari bath ).jpg](https://commons.wikimedia.org/wiki/File:Chow_chow_bath_(_khara_bath_%26_kesari_bath_).jpg)
- Poori Sagu: [Indian food.jpg](https://commons.wikimedia.org/wiki/File:Indian_food.jpg)
- Bisi Bele Bath: [Bisibele bath.jpg](https://commons.wikimedia.org/wiki/File:Bisibele_bath.jpg)
- Lemon Rice: [Lemon Rice.JPG](https://commons.wikimedia.org/wiki/File:Lemon_Rice.JPG)
- Curd Rice: [Curd Rice.jpg](https://commons.wikimedia.org/wiki/File:Curd_Rice.jpg)
- Mini Meals: [South-Indian thali.jpg](https://commons.wikimedia.org/wiki/File:South-Indian_thali.jpg)
- Kesari Bath: [Kesari Bath 1.jpg](https://commons.wikimedia.org/wiki/File:Kesari_Bath_1.jpg)
- Filter Coffee: [Filter-Coffee.jpg](https://commons.wikimedia.org/wiki/File:Filter-Coffee.jpg)

## Frontend design
The responsive customer menu includes a compact hero, ordering-status notice, searchable dish cards, category filters, and a mobile-friendly layout. Fonts are loaded from Google Fonts and use local fallbacks if unavailable.

## Office lunch-box workflow and kitchen report

Two kitchens are automatically initialized as `kitchen-1` and `kitchen-2` with Mongoose. There is no need to reset Atlas, and existing customer orders/menu records stay intact.

1. Register a customer account with the email that represents an office (or use an existing customer login).
2. Log in as the admin. In **Admin → Offices**, add an office name, the exact registered customer email, and choose Kitchen 1 or Kitchen 2. Each customer can represent one office. Only the admin can assign or reassign kitchens.
3. Log in as that customer and open **Office** in the navigation. Enter the veg and non-veg quantities separately (combined total 1–500) and optionally packing notes. The app checks the 10:00 AM **Asia/Kolkata** cutoff on the backend.
4. Re-enter a corrected count *before* cutoff to replace the office's existing count rather than making another order. A unique MongoDB index on `officeId + serviceDate` prevents duplicates.
5. In **Admin → Offices**, check the production report. Each kitchen's total is calculated from its confirmed office orders for the selected service date. Individual office counts are listed below each kitchen. Orders are not silently moved between kitchens after an office is reassigned; historic orders retain their assigned kitchen.

**API examples** (require a bearer JWT):
- `GET /api/offices/my` — signed-in customer's office assignment and today's saved order, if any.
- `POST /api/offices/order` — `{"vegCount":100,"nonVegCount":20,"notes":"Reception pickup"}`; submit again before cutoff to update.
- `GET /api/admin/offices` — list offices; `POST /api/admin/offices` — add; `PUT /api/admin/offices/:id` — edit.
- `GET /api/admin/kitchens` — list the two kitchens.
- `GET /api/admin/kitchen-counts?date=2026-12-10` — exact box totals and office breakdown for that date.

These are box-count orders: the existing menu/cart checkout remains a separate flow. Box prices, payment collection, and automatic balancing by kitchen capacity are **not** implemented. Kitchen assignment is intentionally a stable admin choice so daily production totals remain predictable.

## Production launch checklist

The repository is deployment-ready but **not yet deployed**. This requires access to your own Render, Vercel, and Atlas accounts.

1. **Atlas:** Ensure your cluster is active; create a least-privilege application database user for the `annapoorna` database; permit Render's outbound network access securely. Do not publish the Atlas URI.
2. **Render:** Import the GitHub repo via `render.yaml`, or create a web service from branch `dev/backend-stabilization`, with root directory `server`, Node 22, build `npm install`, start `npm start`. The Blueprint pins this branch, sets `/api/health` as the health check, and waits for passing CI before auto-deploy.
3. **Render secrets:** Set `MONGODB_URI`, `JWT_SECRET` (generated by Render or your own long random value), and `CLIENT_ORIGIN` to your eventual Vercel site URL. Keep `SEED_ON_START=false`; use existing Atlas accounts and menu, or seed deliberately with unique secrets.
4. **Vercel:** Import the same GitHub repo, choose the `dev/backend-stabilization` branch for the first deployment/production branch, set **Root Directory** to `client`, framework `Vite`, build `npm run build`, output `dist`, and choose Node 22. Set `VITE_API_URL=https://YOUR-SERVICE.onrender.com/api`.
5. **Final connection:** Once Vercel gives an HTTPS domain, add that *exact* domain to Render's `CLIENT_ORIGIN` and redeploy. Test `/api/health`, login, customer cart, office order submission and kitchen counts before sharing.
6. **Security:** Never put `MONGODB_URI`, `JWT_SECRET`, or seed passwords in Vercel frontend environment settings or Git. Review rights and attribution for externally hosted food images before public launch.

Deployment guidance is based on official documentation: [Render Blueprints](https://render.com/docs/blueprint-spec), [Render Node versions](https://render.com/docs/node-version), and [Vercel Git deployment](https://vercel.com/docs/git). Code configuration alone does **not** create Render or Vercel services.

## Veg/non-veg office ordering
Office orders now require nonnegative integer `vegCount` and `nonVegCount` values with a combined total of 1–500. The backend calculates `boxes`; callers cannot specify a conflicting total. Every kitchen report gives veg, non-veg, and total production counts per kitchen and overall. Old records with only `boxes` remain **unclassified** (shown separately); update those office orders before cutoff rather than guessing their diet type. Integration tests cover the brief's Hebbal (40/20, 9:12), Saraswathipuram (15/0, 9:58), late Law College (0/10, 10:04 rejected) and Hospital (30/0, 8:40) scenario, expecting 85 veg + 20 non-veg = 105 accepted boxes.

## Sprint brief example in Admin → Offices
The **Try the four sample orders** panel is read-only: it shows the supplied office names, timestamps, accepted/rejected status, meal-type pie chart, and example kitchen counts (85 veg, 20 non-veg, 105 total; Law college rejected at 10:04 AM IST). It never inserts fictitious records or bypasses the live backend cutoff. The brief does not specify the kitchen for each office, so the displayed kitchen mapping is explicitly illustrative. Client-side pure-calculation tests and existing API integration tests both cover the scenario. Actual office orders must still come from registered accounts before the live 10:00 AM cutoff.

## Operational planning and kitchen CSV
Admin → Offices includes a selected-date production report and **Download kitchen sheet (CSV)**, which contains office-level veg/non-veg counts plus individual kitchen totals. The file is generated from the authenticated report already loaded; downloading does not modify records. The overview uses the brief's **250 boxes per day** as a planning reference, *not* a hard cap. For a hypothetical wrong-count day, 15 boxes × ₹80 = ₹1,200 of possible waste; the brief estimates an error about once in 20 days. These are scenario assumptions, not verified savings. Orders above 250 are not rejected, but the dashboard signals that the production reference has been exceeded.

## Veg and non-veg menu dishes
Menu items carry a `dietaryType` of `veg`, `non-veg`, or `unspecified` for older unclassified custom items. The customer menu has All / Vegetarian / Non-vegetarian filters and badges. Admin → Menu has a dietary-type selector when adding or editing a dish.

An idempotent menu initializer runs on backend startup, including when `SEED_ON_START=false`, and inserts six illustrative dishes if missing: Chicken Biryani, Egg Curry Meal, Chicken Curry Meal, Egg Fried Rice, Chicken 65, and Veg Lunch Box. It labels only the original 16 starter dishes vegetarian if not previously classified, and does not delete customer records, change existing dish prices, or affect historical orders. Existing custom dishes with unknown classifications remain labelled "Diet not set" until an admin reviews them. Initial dishes use generic placeholder illustrations that can be replaced by the admin with accurate photos. The office lunch-box veg/non-veg **quantity** workflow remains separate from menu/cart ordering.

**Deployment:** These changes were committed to `spandana-builds/annapoorna-tiffin-centre` on `dev/backend-stabilization`. Previously shared Render/Vercel URLs deployed a different repo (`spandana-builds/DI-annapoorna-tiffin-centre`) on `main`; the live site will not update until those projects deploy the changed code.

## Small kitchen-display improvements (brief-focused)
The Admin → Offices kitchen production report automatically refreshes from the authenticated backend every 30 seconds while its browser tab is visible. The manager can disable auto-refresh or refresh manually; the screen displays the last successfully fetched time in IST. Each kitchen has a **Copy kitchen summary** action, producing a text handoff with the service date, that kitchen's veg/non-veg totals, confirmed office breakdown, and any legacy unclassified boxes. The existing CSV export remains. No order is written or changed when copying or refreshing. Tests cover accurate handoff formatting, including unclassified legacy orders. These choices borrow the *principles* of refreshed kitchen counts and prep-sheet handoffs from restaurant KDS systems without introducing unrelated payment, delivery, loyalty, or complex kitchen-ticket workflows.

## Sprint-focused office-only interface (December 2026)
The user-facing product now has **two experiences**:
1. **Office representative**: register an account, ask the manager to link it to an office and assigned kitchen, then submit/replace veg and non-veg daily lunch-box totals strictly before 10:00 AM IST.
2. **Manager/admin**: link representatives to offices, assign Kitchen 1 or 2, review refreshed confirmed counts, view cutoff examples, copy each kitchen's handoff sheet or export CSV.

Removed from the visible app: public individual customer food menu, shopping cart, retail checkout, retail order history, and retail-oriented admin menu/sales management. These were outside the client brief and caused confusion.

**Non-destructive change:** Historical retail account/order/menu records and their legacy backend endpoints were deliberately **not deleted** to avoid breaking existing Atlas data and previously passing integration tests. The database user role `customer` remains an internal compatibility name for an office representative; it does not represent a separate retail role in the new UI. A later breaking API/data migration would be needed for complete backend removal, but none is required for the sprint's office-only workflow. The existing secure authentication and 10:00 AM IST office-order cutoff remain.

**Proposed solution:** Offices send one online, editable-before-cutoff daily veg/non-veg box count. The server consistently rejects submissions at or after 10 AM IST. Orders are stored with each office's assigned kitchen. The manager sees the accurate two-kitchen production breakdown, eliminating manual WhatsApp counting and reducing the chance of shortages or waste. No real savings have been measured; the brief's hypothetical wrong-count loss is 15 × ₹80 = ₹1,200 per error day.

**Deployment:** Prior Vercel and Render deployments were connected to `spandana-builds/DI-annapoorna-tiffin-centre` (`main`) while these changes are committed to `spandana-builds/annapoorna-tiffin-centre` (`dev/backend-stabilization`). Deploy this branch to publish the new office-only interface.

## Kitchen-staff dashboard and order updates
The system supports **three access-controlled roles**: office representative (internal legacy role `customer`), manager/admin, and kitchen staff (`kitchen`). The manager registers/links offices as before, and can now promote an otherwise unassigned registered account into kitchen staff and assign it to exactly Kitchen 1 or Kitchen 2 in **Manager → Kitchen staff accounts**. The staff member must sign in again after assignment.

The kitchen staff page calls `GET /api/kitchen/production`, which checks the signed-in user's **current role and kitchen assignment from the database**. It returns only the assigned kitchen's confirmed office orders and dietary totals, not the other kitchen or manager-wide report. It automatically refreshes from the server every **15 seconds** while visible; staff can refresh immediately and copy the prep summary. Manager totals continue refreshing every 30 seconds. Order corrections made before 10 AM are reflected on the next fetch, not double-counted. The page is read-only and does not bypass the server's 10:00 AM IST cutoff.

Manager-only routes: `GET /api/admin/kitchen-staff` lists assigned staff; `POST /api/admin/kitchen-staff` accepts `{"email":"registered-staff@example.com","kitchenId":"kitchen-1"}` to assign staff. Office representatives cannot be reassigned to staff, and staff cannot call admin report endpoints. This is a **web dashboard update** mechanism, not SMS, WhatsApp, email, or push notifications; staff should keep the dashboard open or reopen it to receive updates.
