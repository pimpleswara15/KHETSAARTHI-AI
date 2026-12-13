# KhetSaarthi AI
Power By- BachatAI ..........Every Harvest Deserves Its Best Value…….
https://khetsaarthi-ai-server-theta.vercel.app/


**KhetSaarthi AI** is a farmer-first agricultural decision and marketplace platform. It helps a grower record a harvest, understand what that harvest is really worth, find a matching buyer, and act before produce spoils — while giving buyers a direct, transparent view of available farm lots and giving admins a verification workspace.

The application is a React single-page frontend backed by an Express + MongoDB API. Everything described below is implemented in this repository unless it is explicitly listed under **Planned enhancements**.

---

## Table of contents

1. [Vision and objectives](#vision-and-objectives)
2. [The farmer-to-buyer marketplace concept](#the-farmer-to-buyer-marketplace-concept)
3. [Roles](#roles)
4. [Implemented features](#implemented-features)
5. [Bachat AI](#bachat-ai)
6. [Interactive 3D Farm-to-Home experience](#interactive-3d-farm-to-home-experience)
7. [Authentication and user management](#authentication-and-user-management)
8. [Orders, enquiries and money](#orders-enquiries-and-money)
9. [Global voice assistant](#global-voice-assistant)
10. [Technology stack](#technology-stack)
11. [Project structure](#project-structure)
12. [Installation](#installation)
13. [Environment configuration](#environment-configuration)
14. [Running the application](#running-the-application)
15. [API surface](#api-surface)
16. [Testing](#testing)
17. [Production build](#production-build)
18. [Security and privacy](#security-and-privacy)
19. [Known limitations](#known-limitations)
20. [Planned enhancements](#planned-enhancements)

---

## Vision and objectives

Small and mid-sized Indian growers usually decide when and where to sell with very little information. Mandi prices move daily, transport costs eat into the difference between two markets, perishable produce loses value every day it waits, and buyers are found through informal networks.

KhetSaarthi AI exists to close that information gap with numbers the farmer already owns:

- **Record the real harvest** — crop, quantity, harvest date, asking price, production cost.
- **Show the money honestly** — every path (mandi, direct buyer, split sale) is compared on *net* proceeds after freight and spoilage, never on gross price alone.
- **Prevent waste** — surface uncommitted surplus early, before it becomes loss.
- **Connect directly** — match produce to registered buyers without a forced checkout or a middleman lock-in.
- **Speak the farmer's language** — English, Hindi and Marathi across the interface, the assistant and voice commands.

The guiding principle throughout the codebase is **honesty over optimism**: demo benchmarks are labelled as demo, estimates are separated from recorded facts, and the application says "I cannot" rather than inventing a number.

## The farmer-to-buyer marketplace concept

```
Farmer records a harvest lot  ──▶  Bachat AI analyses value, risk and timing
                                            │
                                            ▼
                        Buyer matching against registered buyer profiles
                                            │
                                            ▼
                    Farmer sends a direct enquiry (quantity + proposed price)
                                            │
                                            ▼
                 Buyer accepts / rejects / negotiates in the buyer workspace
                                            │
                                            ▼
              Accepted deals roll up into recorded revenue in the Impact Meter
```

There is no cart and no forced checkout. A deal is a **recorded, negotiated enquiry** between a named farmer lot and a named buyer. This keeps the farmer in control of the price and keeps the platform out of the payment path.

## Roles

| Role | Workspace | Capabilities |
| --- | --- | --- |
| **Farmer** | `/farmer/*` | Manage crop lots, compare selling paths, view surplus/price/demand intelligence, send enquiries to buyers, manage profile and optional verification, use Bachat AI and the voice assistant |
| **Buyer** | `/buyer/*` | Browse available farm lots, review matched opportunities, raise and respond to enquiries, manage business profile |
| **Admin** | `/admin/*` | Platform overview, user management view, review optional farmer verification submissions |

Role permissions are enforced in three places: the JWT carries the role, `authorizeRoles` middleware guards every protected API group, and `ProtectedRoute` guards the frontend routes. Public registration is limited to `farmer` and `buyer`; an `admin` account can only be created server-side (the demo seeder does this).

## Implemented features

### Farmer dashboard

- **Decide** (`/farmer/decide`) — harvest decision workspace: pick a lot, change quantity/date/price, and compare mandi, direct-buyer and split-selling paths on net proceeds after freight and spoilage.
- **Harvest / My Farm** (`/farmer/harvest`) — create, edit and delete crop lots; each lot carries crop, category, harvest date, harvested/committed/available quantity, unit, expected price, optional production cost and description. Optional Kisan-card style verification can be submitted here.
- **Buyers** (`/farmer/buyers`) — matched buyers with match percentage, quantity compatibility and location context; contact details stay private until an enquiry is accepted.
- **Deals** (`/farmer/deals`) — all enquiries raised by the farmer with status tracking.
- **Bachat AI Studio** (`/farmer/bachat-ai`) — see [Bachat AI](#bachat-ai).
- **My Insights** (`/farmer/insights`) — profit leaks, impact meter, analysis history.
- **Notifications** and **Settings** — read/unread notification list; profile, farm details and preferred language.

### Buyer marketplace

- **Dashboard** — procurement summary and platform activity.
- **Opportunities** — live list of farmer lots (crop, quantity, harvest date, asking price, location, verification status) sourced from the API.
- **Enquiries** — raise an enquiry against a lot with requested quantity, proposed price and a message; track status (`Pending`, `Accepted`, `Rejected`, …).
- **Business profile** — business name, type (`Grocery Shop` / `Wholesale Buyer`), location, interested crops and required quantity.

### Admin

- **Dashboard** — platform counts and recent activity.
- **Users** — farmer/buyer directory with role, location and verification state.
- **Verifications** — review optional farmer submissions and set `Verified` / `Not Verified` with notes.

### Public site

- Landing page with the scroll-driven **3D Farm-to-Home** story.
- About and Features pages, farmer registration, buyer registration, login.
- **Offline demo mode** — a clearly-labelled, database-free walkthrough of the farmer, buyer and admin workspaces for evaluation on stage. Demo data is stored per role in `localStorage` and is never presented as live data.

## Bachat AI

Bachat AI is the intelligence layer of KhetSaarthi AI. The Studio has six tabs:

| Tab | What it actually does |
| --- | --- |
| **Prices** | Compares the farmer's asking price against dated, explicitly-labelled demo regional benchmarks and the stored suggested range |
| **Surplus** | Flags uncommitted stock that exceeds estimated short-term demand, with estimated value at risk |
| **Demand** | Demand radar per crop from historical demo demand plus registered buyer requirements |
| **Chat** | Bachat AI Copilot — see below |
| **Simulator** | Smart Price Simulator (mandi / direct / wait / discount scenarios) and the What-If Lab |
| **Insights** | Profit leak detector and impact meter: recorded actual revenue vs. estimated opportunity on remaining stock |

### How the Copilot answers

The Copilot is grounded, not generative-by-default:

1. The frontend sends the question to `POST /api/intelligence/copilot`.
2. The backend loads that authenticated farmer's own records (crops, surplus, harvest clock, buyer matches, profit leaks, impact meter).
3. **If `AI_API_KEY` is configured**, the question and a sanitised context JSON are sent to the configured provider (OpenAI-compatible endpoint, or Gemini when `AI_PROVIDER=gemini`) with strict grounding rules: answer only from the supplied context, separate facts from estimates, never invent prices, buyers or schemes.
4. **If no key is configured, or the provider call fails**, the backend answers from the deterministic BachatAI decision engine, which computes the same figures directly.
5. The reply carries a `mode` (`external_llm` or `deterministic_engine`) and a `modelLabel`. The chat header shows that label, so the interface never claims an AI reply that did not happen. If the service cannot be reached, an explicit notice is shown above the conversation.

> **Current configuration:** no AI provider key is set in this deployment, so Copilot answers come from the deterministic engine. The external-LLM path is implemented and configurable, but it has not been exercised against a live provider key here.

The Copilot also supports a deterministic "record a harvest" command (for example *"add 200 kg tomato"*), which always asks for confirmation before creating a crop through the normal crop API.

## Interactive 3D Farm-to-Home experience

The landing page tells the supply story in five scroll-linked stages — farmer and harvest, packing, transport, buyer, customer table — rendered with React Three Fiber in a sticky viewport:

- Cinematic `CatmullRomCurve3` camera path driven by scroll progress (no scroll hijacking).
- Procedural canvas textures (soil, grass, road, wood, terracotta, plaster) so there are no external asset downloads.
- Instanced crop rows, articulated figures, a driveable produce truck with rotating wheels, a storefront and a veranda scene.
- **Mobile-first rendering budget**: phones get a lower device-pixel-ratio cap and no real-time shadow pass.
- **Lite View** toggle and a `prefers-reduced-motion` path that replace the canvas with a static story backdrop.
- **Graceful degradation**: WebGL support is probed before mounting; a render error is caught by an error boundary; a lost GPU context (`webglcontextlost`) is detected and swapped for the fallback with a *Retry 3D scene* action instead of leaving a frozen canvas.
- On small screens the narrative and insight panels collapse to a compact, expandable dock so the scene stays visible; desktop keeps the full two-panel layout.

## Authentication and user management

- **Registration** (farmer and buyer) with server-side validation: name, email, 10-digit mobile, password ≥ 6 characters, matching confirmation, role-specific fields. Passwords are hashed with bcrypt (10 rounds); the hash is never returned by the API.
- **Login** with email + password + selected role. A role mismatch returns `403` with a clear message, bad credentials return `401`, missing fields return `400`.
- **JWT sessions** — HS256 token signed with `JWT_SECRET`, 7-day expiry, carrying the user id and role. The token is stored in `localStorage` and attached as `Authorization: Bearer <token>`.
- **Session restoration** — on load, `AuthContext` calls `GET /api/auth/me`; a valid token restores the user and role profile, an invalid or expired one clears the session and surfaces the reason.
- **Suspension** — `accountStatus: 'suspended'` blocks login and every authenticated request.
- **Profile updates** — `PUT /api/auth/profile` updates the user and the role profile (farmer farm details, buyer business details).
- **Logout** clears the token, user, profile and demo session.
- **Demo mode** is separate from authentication: it grants UI access only, is clearly banner-labelled, and any real API action still requires a real token.

## Orders, enquiries and money

- An **enquiry** is the platform's order record: `farmer + crop lot + buyer + requested quantity + proposed price + message + status`.
- Farmers raise enquiries from the Buyers/Deals views; buyers raise them from the marketplace; both sides can move the status through `Pending` → `Accepted` / `Rejected` / `Completed`.
- **There is no payment gateway, escrow or online checkout in this project.** Money is negotiated between the parties and recorded, not processed. What the platform does compute is revenue:
  - *Recorded actual revenue* comes only from completed enquiries.
  - *Estimated opportunity* is remaining stock × asking price and is labelled as an estimate everywhere it appears.
- Buyer contact details are never part of farmer-facing match payloads: a match exposes only business name, business type, location, interested crops and required quantity (verified by the API tests).

## Global voice assistant

One shared assistant is mounted once in `App.jsx`, so every page — public and portal — has the same small 🎤 button in the corner. There is no permanent assistant card and no chat panel; a compact popover opens only when the microphone is tapped.

**Navigation** (role-aware, English / Hindi / Marathi):

| Spoken command | Farmer | Buyer | Admin |
| --- | --- | --- | --- |
| "Open my dashboard" | `/farmer/decide` | `/buyer/dashboard` | `/admin/dashboard` |
| "Show my crops" | `/farmer/harvest` | `/buyer/opportunities` | — |
| "Open my orders" | `/farmer/deals` | `/buyer/enquiries` | — |
| "Show payments" | `/farmer/insights` | `/buyer/dashboard` | — |
| "Open my profile" | `/farmer/settings` | `/buyer/profile` | `/admin/dashboard` |
| "Go to the buyer page" | `/farmer/buyers` | `/buyer/opportunities` | — |
| "Open Bachat AI" / "बचत उघडा" | `/farmer/bachat-ai` | — | — |
| "Open verifications" | — | — | `/admin/verifications` |

Hindi and Marathi phrasings are supported by the same intent rules (for example *मेरी फसल दिखाओ*, *माझी शेती दाखवा*, *ऑर्डर दिखाओ*, *भुगतान दिखाओ*).

**Actions** (executed through the existing APIs, never simulated):

- **Update crop price** — *"update tomato price to 30"* / *"टोमॅटो भाव ३२ करा"*: resolves the crop from the farmer's own lots, asks for confirmation, then calls the crop `PUT` API.
- **Delete a crop** — *"delete tomato crop"* / *"टमाटर फसल हटाओ"*: requires an explicit confirmation (voice *yes/हाँ/हो* or the Confirm button) before the `DELETE` call.
- **Add a crop** — opens the real add-crop form in My Farm (form data is collected in the existing UI, not invented by voice).
- **Update profile** — opens the existing profile/settings screen.

**Safety behaviour:** recognition is single-shot and user-initiated (`continuous = false`), one `SpeechRecognition` instance is reused, a visible listening state and Stop button are always available, microphone-permission and unsupported-browser cases are reported in the UI, actions are refused for the wrong role, and a failed API call reports the server's error instead of a success message.

Browser support for recognition follows the Web Speech API (Chrome, Edge). Other browsers get a clear "not supported" message and the rest of the application is unaffected.

## Technology stack

**Frontend**

- React 18 + Vite 7 (ESM)
- React Router 6
- Tailwind CSS 3.4 (custom ivory/forest design tokens)
- Recharts (charts), Lucide React (icons)
- Three.js + @react-three/fiber + @react-three/drei (3D scenes)
- Browser Web Speech API (recognition + speech synthesis)

**Backend**

- Node.js + Express 4
- MongoDB Atlas with Mongoose 8
- JSON Web Tokens (`jsonwebtoken`), bcryptjs
- express-rate-limit (auth throttling), multer (optional private document upload), cors, dotenv

**Shared engine** — `src/engine/*` holds the crop catalogue, spoilage and shelf-life models, money math and the selling-path optimiser. The API imports the same modules (`server/controllers/intelligenceController.js` → `src/engine/economics.js`), so client previews and server results cannot drift apart.

## Project structure

```
KhethSaarthi/
├── src/                        # Frontend
│   ├── components/
│   │   ├── bachatAI/           # Studio tabs (prices, surplus, demand, chat, simulator, insights)
│   │   ├── common/             # Shared UI incl. VoiceAssistantMic, VoiceInputButton, ProtectedRoute
│   │   ├── farmer/             # Farmer-only widgets (quality passport, charts, quick add)
│   │   ├── landing/            # Public landing sections
│   │   ├── layout/             # Header, Footer, Sidebar
│   │   └── threeD/             # Farm-to-Home canvas, boundaries, visualisers
│   ├── context/                # Auth, AppData, Language, VoiceAssistant providers
│   ├── data/                   # Fictional demo records
│   ├── engine/                 # Shared deterministic agriculture/finance engine
│   ├── hooks/  i18n/  layouts/  pages/  routes/  services/  utils/
├── server/                     # Backend API
│   ├── config/                 # Env loading, MongoDB connection
│   ├── controllers/  routes/  middleware/  models/
│   ├── services/intelligence/  # Bachat AI analysis + Copilot provider integration
│   ├── tests/                  # Engine, edge-case and API integration tests
│   ├── utils/seedDemo.js       # Fictional demo accounts
│   └── server.js               # App factory + startup
├── tests/                      # Voice intent rule tests
├── index.html  vite.config.js  tailwind.config.js  package.json
└── .env.example
```

## Installation

Requirements: **Node.js 18+** (developed on Node 24), **npm**, and a MongoDB connection string (MongoDB Atlas or a local `mongod`).

```bash
# from the project root
npm install
npm install --prefix server
```

## Environment configuration

The backend loads environment variables from `server/.env` first, then the project-root `.env`. Copy `.env.example` to `.env` and fill in your own values — never commit the real file.

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Token signing key. The server refuses to start without it |
| `PORT` | no | API port (default `5000`) |
| `CLIENT_URL` | no | Comma-separated allowed frontend origins for CORS |
| `NODE_ENV` | no | `development` / `production` / `test` |
| `AI_PROVIDER` | no | `openai` (default, OpenAI-compatible) or `gemini` |
| `AI_API_KEY` | no | Enables the external LLM path for Bachat AI Copilot |
| `AI_API_URL` | no | Override the chat-completions endpoint |
| `AI_MODEL` | no | Model name for the configured provider |
| `VITE_API_BASE_URL` | no | Frontend API base URL for production. Defaults to same-origin `/api` |

In development the Vite dev server proxies `/api` to `http://127.0.0.1:5000`, so no frontend variable is needed. For a split frontend/backend deployment, set `VITE_API_BASE_URL` at build time and add the frontend origin to `CLIENT_URL`.

Optional: seed the fictional demo accounts (`ramesh.demo@khetsaarthi.test`, `annapurna.demo@khetsaarthi.test`, `admin.demo@khetsaarthi.test`) with

```bash
npm run seed --prefix server
```

The seeder refuses to run when `NODE_ENV=production`. It uses `DEMO_PASSWORD` if you set it, otherwise a default demo password.

## Running the application

```bash
# terminal 1 — API (http://localhost:5000)
npm run dev:server

# terminal 2 — frontend (http://localhost:5173)
npm run dev
```

Health check: `GET http://localhost:5000/api/health` → `{ "success": true, "data": { "databaseConnected": true } }`.

Available scripts:

| Command | Location | What it does |
| --- | --- | --- |
| `npm run dev` | root | Vite dev server on 5173 |
| `npm run build` | root | Production frontend build into `dist/` |
| `npm run preview` | root | Serve the built frontend on 4173 |
| `npm run dev:server` | root | Start the API server |
| `npm run test:voice` | root | Voice intent rule tests |
| `npm start` | `server/` | Start the API |
| `npm run dev` | `server/` | Start the API with `--watch` |
| `npm run seed` | `server/` | Seed fictional demo accounts |
| `npm test` | `server/` | Engine, edge-case and API integration suites |

## API surface

All routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

| Group | Routes |
| --- | --- |
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PUT /auth/profile` |
| Crops (farmer) | `POST /crops`, `GET /crops/my-crops`, `GET /crops/:id`, `PUT /crops/:id`, `DELETE /crops/:id` |
| Verification | `GET /verification/my-status`, `POST /verification/submit`, `GET /verification/admin/list`, `PATCH /verification/admin/:id/review` |
| Buyer | `GET /buyer/opportunities`, `GET|PUT /buyer/profile`, `GET|POST /buyer/enquiries`, `PATCH /buyer/enquiries/:id/status` |
| Intelligence (farmer) | `GET /intelligence/overview`, `/demand-radar`, `/surplus-rescue`, `/harvest-clock`, `/buyer-matches`, `/profit-leaks`, `/impact-meter`, `/history`; `POST /intelligence/price-simulator`, `/what-if`, `/negotiation-coach`, `/copilot`, `/history`; `GET|POST /intelligence/enquiries`, `PATCH /intelligence/enquiries/:id/status` |

Errors are returned as `{ success: false, message: "..." }` with an appropriate status code; validation errors are mapped to `400`, auth failures to `401`, role failures to `403`, duplicates to `409`.

## Testing

```bash
# Backend: shared engine, edge cases, and full API integration against an in-memory MongoDB
npm test --prefix server

# Voice command intent rules (English / Hindi / Marathi, roles, confirmations)
npm run test:voice
```

The backend suite covers unit maths (money, spoilage, split optimiser), degenerate inputs, and API integration including registration, duplicate email rejection, correct/incorrect login, crop CRUD with ownership checks, buyer privacy, and admin-only verification review.

## Production build

```bash
npm run build
```

The build emits `dist/` with vendor chunks split for React, charts, icons and Three.js. Serve `dist/` behind any static host or reverse proxy and point `/api` (or `VITE_API_BASE_URL`) at the Express server.

## Security and privacy

- **Secrets** live in `.env` files that are git-ignored; `.env.example` documents the keys with placeholder values only. No API key, password or connection string is committed or shipped to the browser.
- **AI keys are server-side only.** The frontend never sees `AI_API_KEY`; provider calls are made by the backend.
- **Passwords** are bcrypt-hashed and excluded from every API response (`select: false` plus a `toJSON` transform).
- **Tokens** are signed JWTs with a 7-day expiry; the server fails fast at startup if `JWT_SECRET` is missing rather than emitting opaque 500s.
- **Authorization** is enforced per route group by role middleware, and crop/intelligence operations resolve the record and verify ownership before acting — a farmer cannot read or modify another farmer's lot.
- **Rate limiting** throttles `/auth/login` and `/auth/register` (40 requests / 15 minutes per IP).
- **CORS** uses an explicit allowlist from `CLIENT_URL` plus local dev origins; unknown origins are rejected.
- **Uploads** (`server/uploads/`) are stored outside the static path and are never served publicly; only metadata and a masked reference are exposed.
- **Buyer PII** is never included in farmer-facing match payloads; only public business discovery fields are returned.
- **Voice** recording is never continuous: recognition starts only on an explicit tap, stops after one utterance, and exposes a Stop control. Audio is handled by the browser's speech service, not stored by this application.
- **Honest data labelling** — every seeded benchmark, demo record and estimate is labelled as such in the UI and API payloads.

## Known limitations

- **No online payments** — money is negotiated and recorded, never processed.
- **Market data is not live** — price benchmarks are dated demo values (`SNAPSHOT_META.isLive = false`), clearly labelled as historical/demo.
- **External LLM path unverified in this environment** — no `AI_API_KEY` is configured, so only the deterministic Copilot path has been exercised end to end.
- **Bachat AI Copilot default briefing is English** — Hindi/Marathi replies are produced for the specific intents (priority, surplus, buyers, price, revenue) but the general portfolio summary falls back to English.
- **Voice recognition depends on the browser** — Web Speech API support (Chrome/Edge); no recognition in Firefox or on unsupported devices, where the UI says so.
- **Verification is optional and self-declared** — no government database integration.
- **Demo mode is a UI walkthrough** — its records live in `localStorage` and are never sent to the API.

## Planned enhancements

Not implemented in this repository:

- Payment/escrow integration and invoicing.
- Live mandi price feeds and weather or agronomy advisory.
- SMS/WhatsApp notifications.
- Multi-language Copilot coverage for every answer branch.
- Mobile apps and offline-first sync.
- Automated logistics booking (the current transport cost is an estimate, not a booking).
