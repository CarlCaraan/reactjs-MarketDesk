# MarketDesk Frontend

![React](docs/badges/react.svg)
![TypeScript](docs/badges/typescript.svg)
![Vite](docs/badges/vite.svg)
![Tailwind CSS](docs/badges/tailwindcss.svg)

MarketDesk is a personal investing workspace for stock news, trade history, portfolio tracking, and local RAG-powered chart research. It does not place orders. This repository contains the React client; see the [FastAPI backend](https://github.com/CarlCaraan/fastapi-MarketDesk) for API and database details.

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

| Where to start | What it does |
| --- | --- |
| [`src/main.tsx`](src/main.tsx) and [`src/style.css`](src/style.css) | Mount the React app and load global theme tokens |
| [`src/features/landing/`](src/features/landing/) and [`src/features/auth/`](src/features/auth/) | PIN entry, session restore, and same-origin auth requests |
| [`src/features/workspace/`](src/features/workspace/) | App shell, navigation, shared panel styles, and daily footer |
| [`src/features/overview/Overview.tsx`](src/features/overview/Overview.tsx) | Overview metrics and recent trades |
| [`src/features/portfolio/PortfolioPage.tsx`](src/features/portfolio/PortfolioPage.tsx) | How the Portfolio cards fit together |
| [`src/features/portfolio/cash-ledger/CashLedger.tsx`](src/features/portfolio/cash-ledger/CashLedger.tsx) | Deposits, withdrawals, saved Gotrade value, and net contributions |
| [`src/features/portfolio/target/PortfolioTargetCard.tsx`](src/features/portfolio/target/PortfolioTargetCard.tsx) | Target form and progress; calculations in `portfolioTarget.ts` beside it |
| [`src/features/portfolio/reports/ReportFolder.tsx`](src/features/portfolio/reports/ReportFolder.tsx) | Open PDF folder, scan reports, and import trades |
| [`src/features/settings/ChangePin.tsx`](src/features/settings/ChangePin.tsx) | Change PIN form |
| [`src/features/market-emailer/`](src/features/market-emailer/) | Recipients, PHT schedules, and copyable Google Apps Script digest |
| [`src/features/market/`](src/features/market/) | Scheduled U.S. market phase, next session countdown, and New York clock |
| [`src/features/watchlist/`](src/features/watchlist/) and [`src/features/news/`](src/features/news/) | Watchlist, ticker news, and Today Alerts |
| [`src/features/technical-analysis/`](src/features/technical-analysis/) | Saved chart examples and read-only default patterns |
| [`src/features/research/`](src/features/research/) | Chart input, local review request, and results with source links |

FastAPI verifies the PIN and issues the HttpOnly session cookie. The browser saves the theme, amount visibility, and daily quote in `localStorage`, but not the PIN or session token.

## Run locally

On the configured Windows machine, the **MarketDesk** desktop shortcut starts FastAPI and Vite when needed and opens `http://localhost:5173`. The shortcut and launcher are local files, not included in this repository.

For manual startup, first start the configured backend on `127.0.0.1:8000` using its README. Then open Command Prompt in the frontend repository:

```cmd
npm.cmd ci
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

Run `npm.cmd ci` after cloning or when the lockfile changes. Open `http://localhost:5173` and keep the terminal open while using the app; press **Ctrl+C** to stop Vite. Use `npm test`, `npm run lint`, and `npm run build` to verify the frontend. The six-digit PIN gate is for local use, not internet-facing authentication.

**Access:** On first run, set a display name and confirm a six-digit PIN. On subsequent sign-ins, the sixth digit submits automatically. Change your name or PIN in **Settings**; a successful PIN change signs out existing sessions.

**Gotrade PDFs:** After signing in locally on Windows, use **Portfolio → Open reports folder** to open the ignored `local_reports/` directory in the backend. Copy PDFs there manually, then click **Scan reports** to review extracted trades. The preview does not save transactions. After applying backend migration `sql/002_portfolio.sql`, click **Import ready trades**. Saved transactions and share balances load from PostgreSQL. Overview shows trade cash history, fees, and recent transactions (not live market value or P&L).

## Your deposits

In **Portfolio → Add deposit**, enter the date and PHP amount. The API stores both amounts, the USD/PHP rate, and the reference date in PostgreSQL. It uses the latest Frankfurter reference rate on or before the deposit date (within seven days); amount-only edits preserve the stored rate. If rate lookup fails, no write is made. The USD figure is an estimate, not the broker's actual USD credit.

Optionally enter your current Gotrade account value (including cash), choose PHP or USD, and click **Save value**. With backend migration `sql/007_gotrade_account_value.sql`, the amount and currency are shared through PostgreSQL. If no shared value exists, the previous local value from this browser can prefill the form; review it before saving. Clearing the amount and saving removes the shared value. The alternate-currency display uses the latest dated Frankfurter reference rate. This is a manual snapshot, not trading P&L or a live valuation.

### Withdrawals

Use **−** below **+** on desktop (or **Record withdrawal** on mobile). Enter the date and USD amount of a completed withdrawal; this does not move funds. Opt in with **Apply to Go Trade Current Value?** only if your saved value does not already reflect the withdrawal. Linked edits apply only the difference, and deletion reverses the deduction. Manually replacing the snapshot resets these links; older browser-only links are not imported. The USD comparison uses estimated deposits minus recorded USD withdrawals. If the saved account value is PHP and there are withdrawals, switch to USD to see the comparison.

## Watchlist & News

**Market News** shows the last 48 hours of U.S. market and ticker headlines from the briefing's RSS sources. It checks for updates about every 30 seconds while the page is visible; publication delays depend on the source. Open a card to read the available source excerpt, context, and a link to the full article. The in-app feed does not change the email schedule.

Use **+ Add tickers** to save up to five unique symbols, then **Edit** or **Delete** individual entries. **Today Alerts** below the desktop sidebar (after the main content on mobile) shows up to three important headlines published today in Philippine time, prioritizing holdings and then watchlist tickers. It does not send notifications.

## AI Research

Select one ticker from **Current Holdings** or **Your Watchlist**, add a screenshot showing the same ticker, choose a chart range (default `1W`), and click **Generate**. The backend retrieves chart examples from the **Technical Analysis** library and recent ticker news before asking the local model to review them. The result shows a close or partial pattern match, or **No clear match**, plus available news links and evidence-linked pros and cons. This is retrieval-augmented generation (RAG), not a Buy/Sell recommendation. See the backend README for Ollama setup. Custom patterns can be edited; entries marked **System default** are read-only.

## Market Emailer

**Portfolio watchlist** in Market Emailer and the generated briefing list **Current Holdings** (imported open positions) and **Your Watchlist** separately. A ticker can appear in both lists, with one quote lookup. Update your existing Apps Script `Code.gs` after changing the list.

Click **ⓘ** beside **Email settings** to review the briefing sections and saved preferences. Add public Facebook Pages in the **+** drawer. Each Page name and link is stored as a pair in PostgreSQL and included in generated code. Older link-only entries remain available; enter a name the next time you save. There are no default Pages. The briefing skips Facebook entirely if no Pages are configured; otherwise it includes a short excerpt only when it can verify the public timeline, or shows the Page link.

If the email shows only Page links, save the latest generated `Code.gs` and run `testFacebookConnection` in Apps Script. The execution log reports the result per Page, in saved order, without sending mail or using up a post. If it finds a public market post, run `sendTestEmail` to see the excerpt in Gmail. The Page link is used when Facebook omits a direct post link.

Open **Market Emailer** (under **More** on mobile), then use **+** to set the To and CC addresses, daily Philippine-time schedules, and news alert preference. Apply backend migration `sql/008_market_emailer_settings.sql` to save these settings in PostgreSQL. If no shared settings exist, open **+** in the browser with your old settings, review the prefilled values, and click **Save settings**. **Generate code** uses the same open share balances as Overview; it includes ticker symbols only, not share counts or trading amounts. Copy the generated `Code.gs` and follow the modal instructions in your existing Google Apps Script project. Saving settings does not deploy or send email. After changing holdings or settings, generate and paste the new code again, then rerun the installer if the schedules or alert trigger settings changed.

## Portfolio target

Set a target in PHP or USD in the Portfolio tab. After backend migration `sql/006_portfolio_target.sql`, the target is saved in the same PostgreSQL database as the trades and shared between browsers using that database. If the database has no target yet, the form prefills the previous target from this browser, if one exists. Review it and click **Save target** to make it shared. Progress uses net cash invested from imported trades, not market value or profit. PHP targets use a dated [Frankfurter USD/PHP reference rate](https://frankfurter.dev/) to show an estimated USD shortfall. The FX request sends no target or trade data. If the rate is unavailable, the card shows the saved goal without estimating a shortfall.

The eye icon on Overview and Portfolio hides summary amounts, cash history, and target progress from view. It remembers the setting in this browser. Individual transactions stay visible; this is a display preference, not an access control.

## Daily footer quote

The quote alternates at midnight in the Philippines between a KJV verse from [Bible API](https://bible-api.com/) and an inspirational quote from [ZenQuotes](https://zenquotes.io/). FastAPI fetches plain text from the providers; the browser keeps the result for the current day. If there is no saved quote for that day and the API is unavailable, the footer uses the built-in fallback in [`dailyQuote.ts`](src/features/workspace/dailyQuote.ts). No portfolio figures are sent to quote providers. The footer credit is `Carl Caraan © 2026`.

## US market phase

The workspace header shows the scheduled U.S. stock session (Pre-market, Regular Market, Post-market, Overnight, or Closed). It uses the browser clock in `America/New_York`, including daylight saving time, and the [NYSE holiday and early-close calendar](https://www.nyse.com/markets/hours-calendars) for 2026–2028. Sessions follow [Alpaca’s published 24/5 schedule](https://docs.alpaca.markets/us/docs/245-trading); [Gotrade’s 24/5 help page](https://help.heygotrade.com/en/articles/13106046-24-5-trading) notes that availability varies by stock. On early-close afternoons without confirmed broker hours or outside calendar coverage, the badge can show **Hours unconfirmed**. This is a schedule indicator, not a live Gotrade connection or a trade eligibility check. Run `npm test` to check phase boundaries, holidays, and daylight saving time.

## Version 1.0.2 — Change Notes

- The header shows the PHT date, market status, and theme switch in a compact layout. Click **US Market** for the next scheduled session countdown and a moving marker on the New York day clock. The closed view uses a gray `00:00–23:59` track rather than session colors. Click outside or press Escape to dismiss it.

## Version 1.0.1 — Change Notes

- **Market status:** The **Closed** indicator is gray instead of pink in Paper and Graphite. Other phase colors and the schedule are unchanged.
- **Portfolio → Market Emailer:** When an import saves new trades, a reminder offers **Go to Market Emailer** to review refreshed holdings and regenerate your Apps Script code, or **Not now** to stay in Portfolio. The app does not update Apps Script automatically.
- **Landing and profile:** First-time setup asks for a display name and a six-digit PIN with confirmation. Both PIN fields use the same masked six-slot design as sign-in. Existing owners keep their PIN and see their saved name in the greeting. Edit **Name or nickname** under **Settings → Workspace profile**; existing databases need backend migration `011_owner_profile.sql` for edits.
- **AI Research:** A screenshot must show the same ticker as the form selection. Mismatched or unreadable tickers stop the review and explain what to fix.

The navbar and browser tab read the app version from `package.json`. This is an app version update, not a GitHub release announcement.

## Version 1.0.0 — Change Notes

- Your Watchlist in Watchlist & News supports up to five unique tickers.

- Chart review shows close or partial resemblance, styled insight cards, and an animated loading state without model branding or changes to the theme background.

- Chart review requires a ticker and screenshot. The chart range slider defaults to `1W` and offers `1D`, `1W`, `1M`, `3M`, `1TD`, `1YR`, and `5YR`. The selected range is always sent with the request and shown on the result.

- **Generate** now requires one ticker and a chart. It shows the closest visual library match (when identifiable), important ticker news, and a sourced Pros / Cons summary. The earlier readiness API remains available as a legacy fallback.

- AI Research includes an expandable **Experimental short-range setup** with swing levels, ATR-adjusted levels, and relative strength against a named benchmark. This panel does not change the main signal or evidence scores.

- AI Research shows the verdict first, then independent **Buy Readiness** and **Sell Readiness** percentages and an expandable pass/fail checklist. There is no Hold percentage. Scores are not probabilities, and every result retains the not-financial-advice note.

- AI Research shows confirmation levels on neutral results, distinguishes holdings **Hold** from watchlist **Bullish Watch**, **Bearish Watch**, and **No Setup**, and adds a not-financial-advice note to every result.

- AI Research shows **Limited History** with the available daily-session count and short-term observations without a trade signal when the 50-day trend is unavailable.

- AI Research distinguishes **Insufficient Data** from **Hold** and shows the source, US session date, closing price, trend, range and relative volume when completed daily candle data is available.

- Added **Technical Analysis**, a personal Bullish/Bearish chart-pattern library below Watchlist & News (on mobile, under More). Upload a chart image and optionally record the setup, confirmation, invalidation, and source. Patterns are saved through the local API, not in browser storage.

**First release version.** The navbar and browser tab read the app version from `package.json`. This version number does not indicate that a GitHub release has been published.

## Current features and verification

| Area | Implemented | Verification |
| --- | --- | --- |
| Workspace and access | Responsive Paper/Graphite UI, owner name and PIN setup, session restore, and sign-out | Browser checks for responsive layout and access flows |
| Portfolio | Gotrade preview/import, trades and holdings, deposit and withdrawal ledger, manual account value, PHP/USD target, and amount masking | Import preview, target, and account-value tests |
| Watchlist, News and Alerts | Five saved tickers, 48-hour news feed, ticker filters, and today's important headlines | Watchlist, news sorting, and alert-selection coverage |
| AI Research and Technical Analysis | Chart and news review with local RAG, evidence-linked results, and saved pattern references | Browser checks for chart review; backend tests cover source validation and default-pattern protection |
| Market status | Scheduled session badge, next-session countdown, and a New York time marker | Calendar tests and browser checks for marker movement, midnight rollover, and dismissal |
| Market Emailer | Shared settings and generated Apps Script code for manual installation | Generated-code tests; email delivery runs in Apps Script |
| Daily footer | Rotating sourced quote with local fallback | Day rollover and quote fallback coverage |

## Roadmap and versioning

- **Not implemented:** live portfolio valuation and P&L. Learning Goals is a workspace destination; goal tracking is planned.
- Use `MAJOR.MINOR.PATCH` in app metadata and `vMAJOR.MINOR.PATCH` for verified release tags. Frontend and backend versions are tracked independently. Log changes under the relevant version before tagging.