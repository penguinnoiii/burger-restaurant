# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A demo burger-restaurant ordering site: browse a menu, customize burgers with add-ons, manage a cart, register/log in, and earn loyalty points at checkout. It has a real backend (Express + SQLite) for users, sessions, and cart storage — but auth is still a deliberately simplified demo (see below), not a production auth pattern.

## Commands

```
npm run dev        # start Vite dev server + Express backend together (concurrently)
npm run dev:client # start only the Vite dev server (HMR)
npm run server      # start only the Express backend (http://localhost:4000)
npm run build       # production build to dist/
npm run preview     # preview the production build
npm run lint        # oxlint (see .oxlintrc.json)
```

There is no test suite configured in this project.

## Architecture

**Stack**: React 19 + Vite frontend, plain JavaScript (no TypeScript), `react-router-dom` v7 for routing, CSS Modules per component. Backend is Express on Node's built-in `node:sqlite` module (`server/db.js`) — no external DB server or native build step required. No external state library on the frontend — state is React Context, hydrated from the backend via `fetch`.

**Routing** (`src/App.jsx`): `/menu`, `/cart`, `/payment`, `/login`, `/account`, `/orders`, with `/` redirecting to `/menu`.

**Backend** (`server/`):
- `server/db.js` — opens `server/burger.db` (SQLite file, gitignored) via `node:sqlite`'s `DatabaseSync`, creates `users`, `sessions`, `cart_items`, and `orders` tables if missing.
- `server/index.js` — Express app exposing `/api/auth/{register,login,logout}`, `/api/me` (GET to fetch, PATCH `{ name }` to rename), `/api/me/reset-password` (POST `{ newPassword }` — no old password required, an active session is treated as proof enough of identity for this demo), `/api/cart` (GET/POST/PATCH `:lineId`/DELETE), `/api/checkout` (POST `{ redeemPoints }`), and `/api/orders` (GET, newest first). Reuses `src/data/menuData.js` and `src/utils/pricing.js` directly (they're plain JS/no browser APIs) so prices/points are computed from the same source of truth on both sides — the server never trusts client-supplied prices, only `baseId`/`addOnIds`.
- Every request must send an `X-Client-Id` header (a random id the frontend generates once and keeps in `localStorage`, see `src/utils/api.js`); this is how anonymous (not-logged-in) users get a persistent guest cart. A logged-in request also sends `Authorization: Bearer <token>`. The cart "owner" for a request is the user id if authenticated, otherwise the client id — this is what lets someone build a cart before creating an account.
- On successful login/register, the backend reassigns any cart rows owned by that browser's `clientId` over to the user's id (`reassignCartOwner` in `server/index.js`), so a guest cart survives logging in. Logging back out does not reverse this — the browser reverts to a fresh guest cart under its `clientId` until logging in again.
- Passwords are hashed with `bcryptjs` (`bcrypt.hashSync`/`compareSync`) — this part is real. Sessions are opaque random tokens in a `sessions` table, no expiry/rotation — that part is still demo-grade, not production auth.

**Frontend data layer**:
- `src/utils/api.js` — `apiFetch(path, { method, body })` wraps `fetch('/api' + path, ...)`, attaches `X-Client-Id` and (if present) `Authorization` headers, and throws on non-OK responses. Also owns `getToken`/`setToken` (session token in `localStorage` under `burger_session_token`) and the guest `clientId` (under `burger_client_id`).
- `src/context/AuthContext.jsx` — on mount, if a token exists, calls `GET /api/me` to restore `currentUser`; exposes async `register`/`login`/`logout`, plus `syncUser(user)` to let other contexts push a fresh user object (e.g. updated `points`) after a server response.
- `src/context/CartContext.jsx` — fetches `GET /api/cart` whenever `currentUser?.id` changes (covers initial load, login, and logout); `addItem`/`updateQuantity`/`removeItem`/`clearCart`/`checkout` all call the backend and replace local `items` with the response. `checkout()` is a single `POST /api/checkout` that computes the total, awards points, and empties the cart server-side atomically, returning `{ pointsEarned, total, user }`. Note `CartProvider` calls `useAuth()`, so `AuthProvider` must stay the outer provider in `src/main.jsx`.
- Vite proxies `/api/*` to `http://localhost:4000` in dev (`vite.config.js`); in production the Express app and static build would need to be served from the same origin or with a real proxy in front.

**Cart line-item model**: a line is uniquely identified by its `(baseId, sortedAddOnIds)` combo; the backend upserts on that combo (`findCartLine` in `server/index.js`) so re-adding the exact same burger+add-ons increments `quantity` instead of creating a new row, while a different add-on combo becomes a separate line.

**Auth UX is intentionally still a simplified demo** — real password hashing now happens, and `AccountPage.jsx` lets a logged-in user rename themselves or reset their password without knowing the old one, but there's no email verification, rate limiting, or session expiry. Still called out in the UI copy on `LoginPage` and must not be treated as a production-ready auth pattern to extend without adding those.

**Checkout / payment flow**: `CartPage.jsx`'s "Proceed to Payment" button (only enabled when `currentUser` is truthy; `CartSummary.jsx` renders a login prompt otherwise) just navigates to `/payment` — it does not call the backend. `PaymentPage.jsx` offers three mock payment methods via tabs (Card, QR Code, Bank App — none process a real payment; the QR is a non-functional decorative pattern, see `buildQrPattern` in `PaymentPage.jsx`), all funneling into one shared `finalizeCheckout()` that calls `checkout(redeemPoints)`. Points are awarded server-side at checkout (`POST /api/checkout` in `server/index.js`) via `computePoints` (`src/utils/pricing.js`) — `Math.floor(amountPaid / 10)`, i.e. 1 point per 10 baht *actually paid after any points discount* — and `PaymentPage.jsx` calls `syncUser(result.user)` to reflect the new point total in `AuthContext`. `PaymentPage.jsx` redirects to `/login` if not authenticated and to `/cart` if the cart is empty, except right after a successful payment (cart is emptied server-side as part of checkout) — a local `result` state keeps the confirmation screen showing instead of bouncing away, the same guard-vs-navigate-race pattern used in `AccountPage.jsx`.

**Points-as-discount**: 1 point = ฿1 off, redeemable up to `min(currentUser.points, total)` — the "Use points" input in `PaymentPage.jsx` clamps client-side, but `server/index.js`'s `/api/checkout` re-validates both caps independently (rejects `redeemPoints > user.points` and, separately, `redeemPoints > total`, so a user can't be tricked into an over-redemption even with a manipulated request). Redeeming the full total (`amountToPay === 0`) skips the payment-method tabs entirely and shows a single "Place Order" button, since there's nothing left to actually pay for. The points balance update is `user.points - redeemPoints + pointsEarned` in one `updateUserPoints` call — earning is based on the discounted amount, not the pre-discount total, so redeeming points doesn't let you re-earn what you just spent.

**Order history**: every successful `/api/checkout` also inserts a row into `orders` — a JSON snapshot of the cart items at that moment (`items`) plus `total`/`pointsRedeemed`/`amountPaid`/`pointsEarned`/`createdAt`, keyed by `user_id`. This is an immutable receipt, independent of `cart_items` (which gets cleared) and independent of `menuData.js` changing later (e.g. price changes don't retroactively alter old orders since the snapshot is stored, not recomputed). `OrderHistoryPage.jsx` (routed at `/orders`, linked from `AccountPage.jsx`) fetches `GET /api/orders` on mount and renders newest-first; orders placed before this feature existed are not backfilled (the table starts empty).

**Known React Router v7 gotcha** (see `src/pages/AccountPage.jsx`): navigating away via `navigate()` and clearing auth state via `logout()` in the same handler are not guaranteed to land in the same render pass (now doubly true since `logout()` is async — it awaits a `POST /api/auth/logout` before clearing state). A page-level "redirect to `/login` if logged out" guard can fire using a stale location before the navigation commits, causing a visible bounce through `/login`. The fix pattern used here is a local `loggingOut` flag that neutralizes the guard for the duration of the logout action — reuse this pattern (rather than `flushSync` or `setTimeout`, both of which were tried and did not reliably fix it) if similar guard/navigate races come up elsewhere.

**Menu/pricing data**: `src/data/menuData.js` holds `BASE_ITEMS` (burgers) and `ADD_ONS` as the single source of truth; `src/utils/pricing.js` has all price/points math (`computeUnitPrice`, `computeLineTotal`, `computeCartTotal`, `computePoints`). Both are imported directly by `server/index.js` as well as the frontend — keep them framework-free (no React/browser APIs) since they run in both places.
