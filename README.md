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

**Gotrade PDFs:** After signing in locally on Windows, use **Portfolio → Open reports folder** to open the ignored `local_reports/` directory in the backend. Copy PDFs there manually; imports are not implemented yet.

## Version 0.1.0 — Change Notes

**Development baseline**, not a published release. The navbar reads the app version from `package.json`.

| Area | Change notes | Verification |
| --- | --- | --- |
| Landing page | Compact responsive layout, Paper and Graphite themes, radial theme transition, grayscale pixel art, decorative market-chart pattern, and version label | Desktop and mobile checked |
| Workspace access | Six masked boxes, invalid PIN and cooldown messages, session restore on refresh, and sign-out | Browser-tested against FastAPI and temporary PostgreSQL |
| Dashboard | Post-login Overview, desktop sidebar and mobile bottom menu, planned-feature empty states, and a decorative animated grayscale pixel sprite. No live market data or portfolio CRUD yet. | Browser checks cover navigation, responsive layout, and reduced motion |

## Roadmap and versioning

- **Planned features:** stock news and watchlist, transaction history and holdings, AI-assisted research, learning goals, and the MarketDesk morning digest.
- **Planned tooling:** TradingView Lightweight Charts for visualization; GitHub Actions, Docker, and Azure for CI/CD and deployment; Apps Script for email delivery.
- Use `MAJOR.MINOR.PATCH` in app metadata and `vMAJOR.MINOR.PATCH` for verified release tags. Frontend and backend versions are tracked independently. Log changes under the relevant version before tagging.