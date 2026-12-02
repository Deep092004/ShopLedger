# Repository Guidelines

## Project Structure & Module Organization

This is a small Node.js/Express POS app. `server.js` configures the app and serves the browser UI; `config.js` holds shop, tax, coupon, and inventory settings. HTTP handlers live in `routes/` (products, orders, customers, reports), with business logic in `lib/` (pricing, tax, coupons, inventory, ledger, orders, persistence, reports, dates, and invoices). The UI is `public/index.html`, `public/js/app.js`, and `public/css/style.css`. Runtime records are in `data/db.json`; the architecture diagram is in `docs/architecture.svg`. There is no test directory or test suite currently.

## Build, Test, and Development Commands

There is no separate build step. With dependencies installed, run:

- `npm start` — starts the Express app at the configured port (default 3000).
- `npm test` — currently a placeholder that exits with “no test specified”; it does not run tests.

For manual checks, exercise the POS, order history, Khata settlement, reports, and printable invoice in a browser. Do not treat manual checks as automated coverage.

## Coding Style & Naming Conventions

Follow the existing CommonJS JavaScript style: two-space indentation, `var`, semicolons, and single-quoted strings. Use descriptive camelCase for functions and variables, and keep route handlers in their matching `routes/*.js` file. Put reusable business rules in `lib/` rather than duplicating calculations across routes or UI code. Keep the browser UI in the existing HTML, JS, and CSS files; no formatter or linter is configured.

## Testing Guidelines

No testing framework, coverage threshold, or test naming convention is configured. If adding tests, first introduce a clear runner and document its command. For changes to totals, GST, coupons, stock, or Khata, include focused checks for valid input, boundary values, and rejected requests. Confirm invoice figures against saved order totals when changing pricing logic.

## Commit & Pull Request Guidelines

Recent commits use short, lowercase, descriptive summaries (for example, “customer khata credit ledger and order cancellation”); follow that style. Pull requests should explain the behavior change, list affected routes/modules, describe manual or automated checks, and include screenshots for visible UI changes. Call out changes to the JSON data shape or pricing behavior.

## Data and Configuration

`lib/store.js` reads and rewrites `data/db.json`; preserve existing records and avoid committing private customer data. Shop details, GST slabs, coupon rules, and the admin key are in `config.js`; use care when changing values that affect billing or data access.
