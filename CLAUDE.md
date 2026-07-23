# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A demo burger-restaurant ordering site: browse a menu, customize burgers with add-ons, manage a cart, register/log in, and earn loyalty points at checkout. It is a front-end-only demo — no backend, no real security. All state (cart, users, session) lives in `localStorage`.

## Commands

```
npm run dev       # start Vite dev server (HMR)
npm run build     # production build to dist/
npm run preview   # preview the production build
npm run lint      # oxlint (see .oxlintrc.json)
```

There is no test suite configured in this project.

## Architecture

**Stack**: React 19 + Vite, plain JavaScript (no TypeScript), `react-router-dom` v7 for routing, CSS Modules per component. No external state library — state is React Context + a shared `useLocalStorage` hook.

**Routing** (`src/App.jsx`): `/menu`, `/cart`, `/login`, `/account`, with `/` redirecting to `/menu`.

**State layers** — two independent contexts, each persisted via `src/hooks/useLocalStorage.js` (a `useState` that lazily reads from and syncs to a `localStorage` key on every change):
- `src/context/CartContext.jsx` — cart line items under key `burger_cart`.
- `src/context/AuthContext.jsx` — user registry under key `burger_users`, current session (a user id) under key `burger_session`. `currentUser` is derived by looking up `sessionUserId` in the `users` array, so both must be read reactively together.

**Cart line-item model**: adding a burger with add-ons computes a composite key `baseId + '|' + sortedAddOnIds.join(',')` (see `lineKey` in `CartContext.jsx`). If a line with that exact combo already exists, its `quantity` is incremented; otherwise a new line is pushed. This is how "same burger, different add-ons" ends up as separate cart rows while identical repeats merge into one.

**Auth is intentionally not secure** — it's a client-side mock: `register`/`login`/`logout`/`addPoints` in `AuthContext.jsx` compare plaintext passwords against the `burger_users` array in `localStorage`. This is called out in the UI copy on `LoginPage` and must not be treated as a real auth pattern to extend.

**Points**: awarded at checkout in `CartPage.jsx` via `computePoints` (`src/utils/pricing.js`) — `Math.floor(total / 10)`, i.e. 1 point per 10 baht spent. Checkout is only enabled when `currentUser` is truthy; `CartSummary.jsx` renders a login prompt otherwise.

**Known React Router v7 gotcha** (see `src/pages/AccountPage.jsx`): navigating away via `navigate()` and clearing auth state via `logout()` in the same handler are not guaranteed to land in the same render pass. A page-level "redirect to `/login` if logged out" guard can fire using a stale location before the navigation commits, causing a visible bounce through `/login`. The fix pattern used here is a local `loggingOut` flag that neutralizes the guard for the duration of the logout action — reuse this pattern (rather than `flushSync` or `setTimeout`, both of which were tried and did not reliably fix it) if similar guard/navigate races come up elsewhere.

**Menu/pricing data**: `src/data/menuData.js` holds `BASE_ITEMS` (burgers) and `ADD_ONS` as the single source of truth; `src/utils/pricing.js` has all price/points math (`computeUnitPrice`, `computeLineTotal`, `computeCartTotal`, `computePoints`).
