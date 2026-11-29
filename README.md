# MarketDesk Frontend

![React](docs/badges/react.svg)
![TypeScript](docs/badges/typescript.svg)
![Vite](docs/badges/vite.svg)
![Tailwind CSS](docs/badges/tailwindcss.svg)

MarketDesk is a personal investing workspace for stock research, recording past trades, and learning. It does not place orders. This repository contains the React client; see the [FastAPI backend](https://github.com/CarlCaraan/fastapi-MarketDesk) for API and database details.

## Tech stack

Badge logos from [Simple Icons](https://simpleicons.org/).

| Technology | Verified local version | Purpose |
| --- | --- | --- |
| React / React DOM | 19.3.1 | Responsive UI and PIN entry |
| TypeScript | 6.0.3 | Typed components and API client |
| Vite | 8.4.0 | Development server, build, and same-origin API proxy |
| Tailwind CSS / Vite plugin | 4.3.5 | Utility CSS alongside CSS Modules and global theme tokens |
| Node.js / npm | 24.18.0 / 11.16.0 | Local tooling and dependency management |
| ESLint | 10.16.0 | Code linting |
| Git / GitHub | 2.56.1 / — | Source control and version tags |

Playwright was used for local browser verification; it is not an application dependency.

## Architecture

`React → same-origin Vite dev proxy → FastAPI → PostgreSQL`

`src/features/landing/` owns the access screen and visual layout, `src/features/auth/` owns the API client, and `src/style.css` holds shared theme tokens. FastAPI verifies the PIN and manages the session. React stores neither the PIN nor the session token in browser storage; only the theme preference is saved to `localStorage`.

## Run locally

Start the configured backend on `127.0.0.1:8000` using its README. Then, from the frontend repository:

```sh
npm ci
npm run dev
```

Open the `Local:` URL printed by Vite. Use `npm run lint` and `npm run build` to check the frontend. The six-digit PIN gate is for local use, not internet-facing authentication.

**Gotrade PDFs:** After signing in locally on Windows, use **Portfolio → Open reports folder** to open the ignored `local_reports/` directory in the backend. Copy PDFs there manually, then click **Scan reports** to review extracted trades. The preview does not save transactions. After applying backend migration `sql/002_portfolio.sql`, click **Import ready trades**. Saved transactions and share balances load from PostgreSQL. Overview shows trade cash history, fees, and recent transactions (not live market value or P&L).

## Portfolio target

Set a target in PHP or USD in the Portfolio tab. The target stays in this browser; trade totals still come from PostgreSQL. Progress uses net cash invested from imported trades, not market value or profit. PHP targets use a dated [Frankfurter USD/PHP reference rate](https://frankfurter.dev/) to show an estimated USD shortfall. The FX request sends no target or trade data. If the rate is unavailable, the card shows the saved goal without estimating a shortfall.

The eye icon on Overview and Portfolio hides summary amounts, cash history, and target progress from view. It remembers the setting in this browser. Individual transactions stay visible; this is a display preference, not an access control.

## Daily footer quote

The quote alternates at midnight in the Philippines between a KJV verse from [Bible API](https://bible-api.com/) and an inspirational quote from [ZenQuotes](https://zenquotes.io/). FastAPI fetches plain text from the providers; the browser keeps the result for the current day. If a provider is unavailable, the footer uses the built-in rotation instead. No portfolio figures are sent to quote providers.

## US market phase

The workspace header shows the scheduled U.S. stock session (Pre-market, Regular Market, Post-market, Overnight, or Closed). It uses the browser clock in `America/New_York`, including daylight saving time, and the [NYSE holiday and early-close calendar](https://www.nyse.com/markets/hours-calendars) for 2026–2028. Sessions follow [Alpaca’s published 24/5 schedule](https://docs.alpaca.markets/us/docs/245-trading); [Gotrade’s 24/5 help page](https://help.heygotrade.com/en/articles/13106046-24-5-trading) notes that availability varies by stock. On early-close afternoons without confirmed broker hours or outside calendar coverage, the badge can show **Hours unconfirmed**. This is a schedule indicator, not a live Gotrade connection or a trade eligibility check. Run `npm test` to check phase boundaries, holidays, and daylight saving time.

## Version 0.1.0 — Change Notes

**Development baseline**, not a published release. The navbar reads the app version from `package.json`.

| Area | Change notes | Verification |
| --- | --- | --- |
| Landing page | Compact responsive layout, Paper and Graphite themes, radial theme transition, grayscale pixel art, decorative market-chart pattern, and version label | Desktop and mobile checked |
| Workspace access | Six masked boxes, invalid PIN and cooldown messages, session restore on refresh, and sign-out | Browser-tested against FastAPI and temporary PostgreSQL |
| Dashboard | Post-login Overview, desktop sidebar and mobile bottom menu, planned-feature empty states, and a decorative animated grayscale pixel sprite. Includes read-only positions and transaction history from the Gotrade import. No live market data. | Browser checks cover navigation, responsive layout, and reduced motion |

## Roadmap and versioning

- **Planned features:** stock news and watchlist, live valuation and P&L, AI-assisted research, learning goals, and the MarketDesk morning digest.
- **Planned tooling:** TradingView Lightweight Charts for visualization; GitHub Actions, Docker, and Azure for CI/CD and deployment; Apps Script for email delivery.
- Use `MAJOR.MINOR.PATCH` in app metadata and `vMAJOR.MINOR.PATCH` for verified release tags. Frontend and backend versions are tracked independently. Log changes under the relevant version before tagging.