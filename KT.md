# Mazaa Games: Knowledge Transfer (KT)

This one document holds everything a new developer needs to take over the project: what it is, how it is built, how to run it, how each feature works, where the code lives, what is unfinished, and the traps to avoid.

> `PROJECT_GUIDE.md` covers the same ground with more step-by-step detail for R2 setup and the upload/QA flow. If the two disagree, the code wins. Update both.

---

## Contents

1. [What the product is](#1-what-the-product-is)
2. [Naming: Mazaa vs Mythri](#2-naming-mazaa-vs-mythri)
3. [Tech stack](#3-tech-stack)
4. [Repository layout](#4-repository-layout)
5. [Running locally](#5-running-locally)
6. [Environment variables](#6-environment-variables)
7. [Architecture](#7-architecture)
8. [Data model (MongoDB)](#8-data-model-mongodb)
9. [Authentication and roles](#9-authentication-and-roles)
10. [API reference](#10-api-reference)
11. [Frontend: pages and components](#11-frontend-pages-and-components)
12. [Feature: developer game upload, build checks and QA test](#12-feature-developer-game-upload-build-checks-and-qa-test)
13. [Feature: moderation (admin review)](#13-feature-moderation-admin-review)
14. [Feature: live game issues](#14-feature-live-game-issues)
15. [File storage: local disk or Cloudflare R2 + CDN](#15-file-storage-local-disk-or-cloudflare-r2--cdn)
16. [Backend scripts (npm run …)](#16-backend-scripts-npm-run-)
17. [Ads (AdSense)](#17-ads-adsense)
18. [Gotchas and things that will bite you](#18-gotchas-and-things-that-will-bite-you)
19. [Current state and work in progress](#19-current-state-and-work-in-progress)
20. [Roadmap / next steps](#20-roadmap--next-steps)
21. [Quick task cookbook](#21-quick-task-cookbook)

---

## 1. What the product is

**Mazaa Games** is a free browser-games portal (HTML5/WebGL), with three kinds of user:

- **Players** browse and play games, like/dislike them, keep favourites and play history, and report broken games. They don't need an account to play.
- **Developers** upload their own games through a **developer portal** (`/developer`). Every upload gets an automated build check, and the developer must run an in-browser QA test before they can submit it for review.
- **Admins** review submissions, publish games, manage the catalogue, categories and users, and handle reported problems (`/admin`).

Games are either **hosted** (a ZIP uploaded to us, extracted and served from our storage/CDN) or **external embeds** (an iframe URL that an admin enters).

---

## 2. Naming: Mazaa vs Mythri

The project was first called **Mythri Games** and was **renamed to Mazaa Games**. Everything now uses the `mazaa` name: the UI, the reporter flags `?mazaa_qa=1` / `?mazaa_live=1`, the QA page `__mazaa-qa.html`, `window.mazaaGameReady()`, the postMessage sources `mazaa-qa` / `mazaa-live` / `mazaa-qa-host`, the npm packages (`mazaa-games`, `mazaa-games-api`) and the R2 bucket (`mazaagames`, domains `cdn.mazaagames.com` / `games.mazaagames.com`).

**Old `mythri` names are still accepted on purpose**, because builds uploaded before the rename have the old reporter written into their HTML in the bucket. Don't remove these until every old build has been re-uploaded:
- the frontend accepts the `mythri-qa` / `mythri-live` message sources, and the QA tool sends "tab hidden" as both `mazaa-qa-host` and `mythri-qa-host`
- the API accepts `?mythri_qa=1` / `?mythri_live=1`
- the reporter still defines `window.mythriGameReady()` next to `mazaaGameReady()`, for games written against the old name
- `storage.ts` treats `__mythri-qa.html` (`LEGACY_QA_PAGE`) as a QA page; `npm run rename-qa-pages` copies old ones to `__mazaa-qa.html`
- upload cleanup also removes leftover `mythri-game-*.zip` temp files

The localStorage token key is `mg_token`. The repo folder on disk is still `mythri-games`.

---

## 3. Tech stack

### Frontend (`frontend/`)
| Tool | Version | Role |
|---|---|---|
| Next.js (App Router) | **16.2.9** | Website. ⚠️ This version has breaking changes compared with older Next.js. Read `frontend/node_modules/next/dist/docs/` before changing framework-level code (see `frontend/AGENTS.md`). |
| React | 19.2.4 | UI |
| TypeScript | 5 | Types; shared ones in `frontend/types/index.ts` |
| Tailwind CSS | 4 (via `@tailwindcss/postcss`) | Styling; theme variables and keyframes in `frontend/app/globals.css` |
| Motion (`motion/react`) | 15 | Animations (dial pop-ups, home page) |
| @iconify/react | 6 | Icons |
| ESLint + eslint-config-next | 9 | `npm run lint` |
| Playwright | 1.61 | Installed, **no tests written yet** |
| Font | Nunito (via `next/font/google`) | |

### Backend (`backend/`)
| Tool | Role |
|---|---|
| Node.js + Express 4 + TypeScript | REST API (`backend/src/index.ts`) |
| ts-node + nodemon | Dev server with reload |
| MongoDB **Atlas** + Mongoose 8 | Database |
| jsonwebtoken / bcryptjs | JWT auth, password hashing (cost 12) |
| express-validator | Request validation |
| multer | Uploads: images 5 MB, videos 100 MB, game ZIPs 300 MB |
| yauzl | Safe ZIP extraction |
| @aws-sdk/client-s3 + mime-types | Cloudflare R2 (S3 API) storage |
| cors, dotenv | |

There is **no CI, no Docker and no automated tests** yet. Deployment is not scripted in the repo.

---

## 4. Repository layout

```
mythri-games/
├── KT.md                  ← this file
├── PROJECT_GUIDE.md       detailed guide (tools, upload/QA flow, R2 setup)
├── .gitignore             ignores .claude local settings
├── backend/
│   ├── .env / .env.example
│   ├── src/
│   │   ├── index.ts               Express app: static /uploads, CORS, routes, Mongo connect, cleanup job
│   │   ├── middleware/
│   │   │   ├── auth.ts            protect (JWT), adminOnly, developerOnly
│   │   │   ├── asyncHandler.ts    wraps async routes so errors reach errorHandler
│   │   │   └── errorHandler.ts    JSON error responses
│   │   ├── models/                User, Game, Category, Submission, GameIssue
│   │   ├── routes/                auth, games, users, categories, developer, moderation, admin
│   │   ├── utils/
│   │   │   ├── gameZip.ts         safe ZIP extraction (zip-bomb / path traversal protection)
│   │   │   ├── buildCheck.ts      14 static checks on an extracted build
│   │   │   ├── qaInject.ts        injects QA / live error reporter scripts into game HTML
│   │   │   ├── submissions.ts     applyDetails, evaluateQa, submitBlockers, publishSubmission, addMessage
│   │   │   ├── storage.ts         local vs R2 driver, publishBuild, deletes, URL building
│   │   │   ├── uploads.ts         multer configs
│   │   │   └── cleanupUploads.ts  finds/deletes orphaned files (daily)
│   │   ├── scripts/               seed, createAdmin, cleanupUploads, migrateToR2, checkR2, rewriteR2Urls
│   │   └── types/express.d.ts     adds req.user
│   ├── uploads/                   local file storage (git-ignored content)
│   ├── data/                      local Mongo data/log folders (not used when on Atlas)
│   └── dist/                      tsc output
└── frontend/
    ├── .env.local
    ├── app/                       routes (App Router), see section 11
    ├── components/                UI components; components/dev/ = developer portal + QA tool
    ├── contexts/AuthContext.tsx   logged-in user, login/logout helpers, token in localStorage
    ├── lib/api.ts                 the ONLY API client (adds Bearer token, throws ApiError)
    ├── lib/gameUrls.ts            builds player/QA URLs for local vs CDN-hosted games
    ├── data/                      static content: categoryContent.ts, gameMeta.ts
    ├── types/index.ts             shared TS types
    ├── public/brand/              logos (svg + animated gifs)
    └── certificates/              local HTTPS certs for `npm run dev:https`
```

---

## 5. Running locally

Prerequisites: Node.js 20+ and npm. You need access to the Atlas cluster, or a local MongoDB.

```bash
# Terminal 1: API on http://localhost:5000
cd backend
npm install
cp .env.example .env     # then fill it in (see section 6)
npm run dev

# Terminal 2: website on http://localhost:3000
cd frontend
npm install
# create .env.local (see section 6)
npm run dev              # or: npm run dev:https  (needed for Facebook Login)
```

First-time data:
```bash
cd backend
npm run seed                                           # sample categories/games
npm run create-admin -- you@example.com Secret123 admin  # admin account (or promote an existing user)
```

Health check: `GET http://localhost:5000/health` returns `{"status":"ok"}`.

Production build: `backend: npm run build && npm start` (runs `dist/index.js`); `frontend: npm run build && npm start`.

---

## 6. Environment variables

**Never commit real values.** `backend/.env` and `frontend/.env.local` hold secrets.

### `backend/.env`
| Var | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGODB_URI` | Atlas connection string (falls back to `mongodb://localhost:27017/managames`) |
| `JWT_SECRET` | Signing secret for login tokens |
| `JWT_EXPIRES_IN` | e.g. `7d` |
| `NODE_ENV` | `development` / `production` |
| `FRONTEND_URL` | Allowed CORS origin in production (localhost:3000 http+https are always allowed) |
| `GOOGLE_CLIENT_ID` | Google sign-in token verification |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | Facebook sign-in |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | Discord OAuth code exchange |
| `STORAGE_DRIVER` | `local` (default) or `r2` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | R2 credentials and bucket (`mazaagames`) |
| `R2_ENDPOINT` | Optional: another S3-compatible endpoint |
| `MEDIA_PUBLIC_URL` | Public base URL for images/videos (e.g. `https://cdn.<domain>`), no trailing slash |
| `GAMES_PUBLIC_URL` | Public base URL for game builds (e.g. `https://games.<domain>`). If empty, the media URL is used |
| `UPLOAD_CLEANUP` | `dry` (log only, default), `on` (delete), `off` |

With `STORAGE_DRIVER=r2`, the server **refuses to start** if any R2 setting is missing (`assertStorageConfig`).

### `frontend/.env.local`
| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL (default `http://localhost:5000`) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google sign-in button |
| `NEXT_PUBLIC_FACEBOOK_APP_ID` | Facebook sign-in button |
| `NEXT_PUBLIC_DISCORD_CLIENT_ID` | Discord sign-in (redirects to `/auth/discord/callback`) |
| `NEXT_PUBLIC_ADSENSE_CLIENT_ID` | `ca-pub-…`; without it, no ads are shown |
| `NEXT_PUBLIC_ADSENSE_SLOT_HOME_BANNER`, `NEXT_PUBLIC_ADSENSE_SLOT_HOME_CORNER` | Home page ad unit IDs |

---

## 7. Architecture

```
 Browser ── Next.js site (:3000) ──fetch + "Authorization: Bearer <JWT>"──▶ Express API (:5000) ── MongoDB Atlas
    │                                                                          │
    │  <iframe sandbox> game                                                   ├─ /uploads/...  (local driver: Express serves files,
    └───────────────────────────────────────────────────────────────────────────┘                 qaInject adds reporter scripts)
                                                                               └─ R2 bucket ── Cloudflare CDN (r2 driver)
                                                                                    cdn.<domain>   = media/
                                                                                    games.<domain> = games/<buildId>/
```

- The frontend is almost entirely **client components** that call the API through `lib/api.ts`.
- Games always run in a **sandboxed iframe**, on a different origin from the site. The only way to see inside a game is the injected reporter script, which talks to the page with `postMessage`.
- CORS: the `/api/*` routes only accept the frontend origin. The `/uploads/*` routes are open to any origin, because games load their own scripts as `crossorigin` and the sandboxed origin is `null`.
- Order in `index.ts` matters: `/uploads/games` (with `qaInject`) is registered **before** the strict CORS policy, and `/api/admin/submissions` **before** `/api/admin`.
- A daily job (`scheduleUploadCleanup`) starts after Mongo connects.

---

## 8. Data model (MongoDB)

All models use `timestamps` (except GameIssue) and add `id` = `_id` in JSON.

**User**: `username` (3–20, unique), `email` (unique, lowercase), `password` (hashed; required only if there's no social ID), `googleId` / `facebookId` / `discordId` (sparse unique), `role` = `user | developer | admin`, `studioName` (public publisher name), `favorites[]`, `likedGames[]`, `dislikedGames[]`, `playHistory[{game, playedAt, count}]`. The password is stripped from JSON.

**Game** (the public catalogue): `slug` (unique), `title`, `description`, `thumbnail`, `embedUrl` (hosted build URL or external URL), `embedWidth/Height`, `previewVideo`, `instructions`, `category`, `tags[]`, `featured`, `plays`, `rating`, `likes`, `dislikes`, `publisher` (default "Mazaa Games"), `mobileCompatibility[]`, `genders[]`, `ageGroups[]`, `developer` (ref User), `submission` (ref Submission). Indexes: category; text index on title+tags.

**Category** (drives the home/games page filters): `label`, `icon`, `filterType` = `category | tag | all`, `filterValue`, `section` = `featured | regular`, `order`.

**Submission** (a developer's game in moderation):
- Details: `title`, `description`, `instructions`, `engine`, `category`, `tags`, `thumbnail`, `previewVideo`, `supportedDevices`, `languages`, `orientation`, `features`, `embedWidth/Height`, `genders`, `ageGroups`, `publisher`
- `build`: `{folder, entry, url, originalName, sizeBytes, fileCount, uploadedAt, checks[], checkStatus}`
- `qa`: `{buildFolder, status, testedAt, device, loadTimeMs, readyTimeMs, avgFps, peakMemoryMb, jsErrors, resourceErrors, consoleErrors, bridgeDetected, gameReadySignal, adCalls[], canvasCount, log[], findings[]}`
- `selfCheck[]`: the IDs of the 9 self-check items the developer ticked
- `status`: `draft | submitted | in_review | changes_requested | approved | rejected`
- `submittedAt`, `reviewer`, `game` (the published Game), `messages[]` (developer/admin/system), `history[]` (status log)
- Fixed option lists are exported from `models/Submission.ts`: `ENGINES`, `DEVICES`, `ORIENTATIONS`, `GAME_FEATURES`, `SELF_CHECK_ITEMS`

**GameIssue** (problems with live games): `game`, `source` = `auto | player`, `kind` (`js-error`, `resource-error`, `load-failed`, or a player reason), `message`, `count`, `samples[]` (recent details), `firstSeen`, `lastSeen`, `resolved`, `resolvedAt`. Identical problems are merged into one row with a count.

---

## 9. Authentication and roles

- Sign-in methods: **email/password** (`/register`, `/login`), **Google**, **Facebook**, **Discord**, and a separate **admin login** (`/admin-login`, used by `/admin/login`).
- The API returns a JWT. The frontend stores it in `localStorage["mg_token"]` (`AuthContext`), and `lib/api.ts` sends it as `Authorization: Bearer …`.
- Backend middleware (`middleware/auth.ts`):
  - `protect`: verifies the JWT and loads `req.user`
  - `adminOnly`: requires role `admin`
  - `developerOnly`: requires role `developer` or `admin`
- Roles:
  - `user`: player
  - `developer`: any user becomes one with `POST /api/developer/become` (the developer layout offers this)
  - `admin`: created with `npm run create-admin`, or promoted in `/admin/users`
- Frontend guards are **client-side only** (`app/admin/layout.tsx` redirects non-admins to `/admin/login`). The real protection is on the API.
- Facebook Login needs HTTPS even in development, so use `npm run dev:https`.

---

## 10. API reference

Base: `NEXT_PUBLIC_API_URL` (e.g. `http://localhost:5000`). 🔒 = needs a login, 🛡 = admin, 👩‍💻 = developer.

**`/api/auth`**
- `POST /register`, `POST /login`, `POST /google`, `POST /facebook`, `POST /discord`, `POST /admin-login`
- `GET /me` 🔒

**`/api/games`**
- `POST /:id/play` (public): counts a play in `Game.plays` and in today's `GameDay` row, returns a play id. `POST /plays/:play/time/:seconds` (public, sent as a beacon by `frontend/components/usePlayTime.ts`): adds time played, never more than really passed. Running plays are in memory (`backend/src/utils/plays.ts`), so this needs a single API process
- Developer statistics: `GET /api/developer/stats` (My Games list) and `GET /api/developer/submissions/:id/stats?days=7|30|90` (`developer/components/stats/`). Days are UTC; days before recording started are `null`
- `GET /?category=&search=` (search matches title or tags; sorted featured first, then by plays), `GET /:slug`
- `POST /:id/like` 🔒, `POST /:id/dislike` 🔒
- `POST /:id/issues`: report a problem (no login; rate-limited per IP: 30 auto + 5 player reports per 10 min)
- `POST /` 🛡, `PUT /:id` 🛡, `DELETE /:id` 🛡 (deleting a hosted developer game sends its submission back to `draft` with a system message, and deletes its issues)

**`/api/users`** 🔒
- `GET /profile`, `GET /favorites`, `POST /favorites/:gameId`, `DELETE /favorites/:gameId`, `POST /history/:gameId`

**`/api/categories`**
- `GET /`; `POST /` 🛡, `PUT /:id` 🛡, `DELETE /:id` 🛡

**`/api/developer`** 🔒 (👩‍💻 for most)
- `GET /options` (engines, devices, features, self-check items), `POST /become`, `POST /upload-image`
- `GET /submissions`, `POST /submissions`, `GET|PUT|DELETE /submissions/:id`
- `POST /submissions/:id/build` (ZIP upload), `/recheck`, `/qa` (save test result), `/submit`, `/withdraw`, `/messages`

**`/api/admin/submissions`** 🛡 (moderation)
- `GET /?status=queue` (queue), `GET /:id`, `POST /:id/review` (claim), `/recheck`, `/approve`, `POST /:id/request-changes`, `POST /:id/reject` (both need a message), `POST /:id/messages`

**`/api/admin`** 🛡
- `POST /upload` (image), `POST /upload-video`, `POST /upload-game` (runs the same build checks; `?force=1` uploads a failing build anyway)
- `GET /stats`, `GET /games`, `GET /categories`, `GET /users`, `PATCH /users/:id/role`
- `GET /issues`, `PATCH /issues/:id` (resolve)

**Static**: `GET /uploads/...` (local driver), `GET /health`

---

## 11. Frontend: pages and components

### Public pages (`frontend/app/`)
| Route | What it is |
|---|---|
| `/` | **Home = the full catalogue.** Navbar with search, genre sidebar, Top 10, a row per genre, all games. Links can open it on a genre or a search (`?category=`, `?tag=`, `?search=`) |
| `/bubbles` | **"Bubbles" page** (the old home page). Games float as bubbles (`BubbleField`). A logo/counter bubble sits at the bottom with a **rotary-phone-style dial** around it (`BubbleActions` → `RotaryDial`): Search, Genres (a second outer ring), Profile, About and so on. The dial opens pop-up panels (`DialPopup` + `DialPanels`) with a circle-reveal Motion animation instead of navigating. The ad box is `HomeAd` (a corner box on wide screens, a top banner on narrow ones); bubbles flow around it. |
| `/games` | Redirects to `/` (old link) |
| `/games/[slug]` | Game page: `GamePlayer` (iframe, load-failure screen, auto issue reporting), info panel, like/dislike, favourite, "Report a problem" |
| `/login`, `/profile` | Auth and the user profile (favourites, history) |
| `/auth/discord/callback` | Discord OAuth redirect target |
| `/about`, `/blog`, `/careers`, `/contact`, `/privacy`, `/terms`, `/developers` | Info pages. `/developers` is a short overview; the full developer guidelines are at `/guidelines` in the developer portal. Text shared with the dial panels lives in `components/siteContent.ts` |
| `/animation-demo` | **TEMPORARY, uncommitted.** Compares opening animations for the dial pop-ups. Pick one, move it into `DialPopup.tsx`, then delete this page |

### Developer portal
- `/developer`: list of the developer's submissions and "become a developer"
- Visitors without an account get the landing page on every page except `/guidelines` and `/login` (`developer/components/landing/`). All other portal pages use the player site's background (`AnimatedBackground`) and glass cards (`.dev-studio` in `shared/styles/globals.css`)
- `/earnings`: balance, monthly amounts per game and payouts; `/guidelines`: rules and earnings terms (text in `developer/app/guidelines/content.ts`)
- `/developer/submissions/[id]`: the 4-step wizard (Details → Build → Test → Submit). It uses `components/dev/QaTool.tsx` and `components/dev/ui.tsx` (shared buttons, inputs, spinner)

### Admin panel (`/admin`, own top bar and sidebar)
- `/admin` (dashboard stats), `/admin/submissions` (+ `[id]` review page with the QA tool in view-only mode), `/admin/games` (`AdminGameForm`, direct upload), `/admin/issues`, `/admin/categories` (`AdminCategoryForm`), `/admin/users`, `/admin/login`
- **Look:** `body.dev-studio` gives the admin panel the developer portal's glass colours. `admin/components/AdminShell.tsx` is the frame: the portal's top bar (logo, account menu) and the player site's icon sidebar that opens on hover (a swipeable bar below `lg`). The login page has a moving wall of live game covers (`CoverWall.tsx`)
- **Refer & earn** (`backend/src/utils/referrals.ts`, portal page `/refer`): `?ref=CODE` is kept in the browser (`developer/components/invite.ts`) and sent when a player becomes a developer. The inviter gets 5% of the net revenue for 12 calendar months, saved with each month (`GameEarning.referrer`, `referralCents`) and added to their balance. An admin can remove an invitation in `/earnings`
- `/earnings`: enter what each developer game earned per month (50% goes to the developer) and record payouts (from $100). Terms: `backend/src/utils/earnings.ts` and `shared/data/earnings.ts`, keep both the same. Models: `GameEarning`, `Payout` (whole US cents)

### Shared pieces
- Home page: `app/page.tsx` (server) reads the games and categories, kept for a minute, and passes them to `components/HomeContent.tsx`, which asks the API itself only if the server got no answer
- `GameImage`: every game picture on the player site. Next.js resizes pictures from the servers in `frontend/lib/imageHosts.ts`; add a new picture server there, or its pictures show at full size
- `app/layout.tsx`: Nunito font, AdSense script (only if the client ID is set), `AnimatedBackground` (parallax blobs), `AuthProvider`
- `Avatar`: profile icon, one of 12 drawn anime faces (`User.avatar`) or the first letter. Chosen on `/profile` and in the portal's account menu (`shared/components/AvatarPicker.tsx`). Ids are in `shared/data/avatars.ts` and `backend/src/models/User.ts`, keep both the same
- `FacetBackground`: low-poly peach/orange background, plus a purple "night" variant for the bubbles page
- `Navbar`, `Footer`, `GameCard`, `GameGrid`, `CategorySection`, `CategoryFilter`, `ConfirmDialog`, `ThemedSelect`, `AdSlot`, `ExitButton`, `AuthModal` / `AuthCard`, the social sign-in buttons
- Brand assets: `public/brand/mazaa-games-logo.svg`, `mazaa-games-logo.gif`, `mazaa-games-full-logo.gif` (new, uncommitted)

---

## 12. Feature: developer game upload, build checks and QA test

**Step 1: Details.** `PUT /api/developer/submissions/:id`. `applyDetails` keeps only the allowed fields and checks values against the fixed lists. The description needs at least 20 characters.

**Step 2: Build.** `POST …/build` with a ZIP.
- `gameZip.ts` extracts it to `uploads/games/<uuid>/`. The unpacked size is capped at 500 MB and the file count at 5000. Absolute and `..` paths are rejected, symlinks skipped, and `__MACOSX`/`.DS_Store` dropped. The upload needs an `index.html`; the shallowest one is the entry point. The ZIP itself is always deleted.
- `buildCheck.ts` runs **static** checks (it never runs the game). Each one returns pass/warn/fail/info:
  1. `index.html` at the root
  2. size (fail over 300 MB, warn over 100 MB or any single file over 50 MB)
  3. file names
  4. executables (fail) and server code (warn)
  5. dev junk
  6. **root-relative paths `/assets/…` (fail: use `./`)**
  7. missing referenced files (fail for scripts and CSS)
  8. external resources (known game SDKs allowed)
  9. ads/trackers
  10. **crypto miners (fail)**
  11. viewport meta tag
  12. Playgama Bridge config
  13. `.br` files (info)
  14. engine detection (info)
- `checkStatus` = the worst result. **A `fail` cannot be submitted.** A new build deletes the old folder (unless the live game uses it) and clears the old QA result. `/recheck` re-runs the checks.
- With R2, `publishBuild` then uploads the files to the bucket and deletes the local copy (see section 15).

**Step 3: QA test** (`QaTool.tsx`, `qaInject.ts`, `evaluateQa`).
- The developer picks a device frame (Desktop 1280×720, Laptop 1024×640, Tablet 820×1180, Phone 390×844 / 844×390). The game loads in a sandboxed iframe with the QA reporter (`?mazaa_qa=1` locally, or `__mazaa-qa.html` on the CDN; see `lib/gameUrls.ts`).
- The reporter `postMessage`s:
  - JS errors and failed resources (including fetch/XHR)
  - `console.error`/`console.warn`
  - load / DOM-ready / canvas count
  - FPS and memory every 2 s
  - Playgama Bridge platform, `game_ready` and ad calls
  - Games without Bridge can call `window.mazaaGameReady()` (the old `mythriGameReady()` still works).
- "Simulate tab hidden" fires `visibilitychange`/`blur`/`focus`. "Finish & save" unlocks after about 8 s (4 s once loaded).
- **The server decides pass/warn/fail** from the raw numbers:
  - fail: the page never loaded, any JS error, load over 30 s, memory over 2 GB
  - warn: load over 10 s, failed requests, console errors, FPS under 20, memory over 1 GB, Bridge without `game_ready`
- The result is tied to `qa.buildFolder`. If the build changes mid-test, saving returns **409**.

**Step 4: Submit.** All 9 self-check items must be ticked. `submitBlockers()` must come back empty: the required details are filled in, the build check is not `fail`, a QA run on the **current** build did not `fail`, and every self-check item is ticked. The developer can `/withdraw` while the submission is in `submitted`.

---

## 13. Feature: moderation (admin review)

```
draft ──submit──▶ submitted ──review──▶ in_review ──▶ approved  (published as a Game)
  ▲                  │                     ├──────▶ changes_requested ──edit──▶ draft
  └────withdraw──────┘                     └──────▶ rejected ──edit──▶ draft
```
- The queue (`/admin/submissions`) shows `submitted` and `in_review`. **Review** claims a submission and moves it to `in_review`.
- **Review steps** (`admin/components/ReviewChecklist.tsx`; card `shared/components/dev/ReviewSteps.tsx`, rules `shared/lib/testFindings.ts`): eight questions, one at a time beside the game. Developers get the same card with the self-check in the Test tab (`developer/components/SelfCheckSteps.tsx`); confirmed points are saved in `selfCheck`, and a new build clears them except "rights". Loading, phone/tablet sizes and ads are answered by the QA tool's runs (`onProgress`) and the build checks; the others say what to do. The moderator's answer always wins, and reported problems are filled in under Request changes. Nothing is saved: a reload starts again.
- **Approve needs proof of testing:** the admin plays the game in the QA tool for at least 8 s after it loads, or ticks "I played this build myself". The API requires `reviewerTested: "qa" | "manual"` and logs which one was used.
- Approve (`publishSubmission`):
  - creates or updates the Game with a unique slug
  - lets the admin set the category and the featured flag
  - needs **override** for a build whose check failed
  - deletes the old build folder when an update is approved
- Request changes and Reject both need a message. Each submission has a message thread and a history log that both sides can see.
- If the developer edits a game that is already live, its submission goes back to `draft`. **The live game keeps its old build until the update is approved.**
- Direct admin upload (`/admin/games` → `POST /api/admin/upload-game`) runs the same checks. A failing build is discarded unless the admin clicks "Upload anyway" (`?force=1`).

---

## 14. Feature: live game issues

1. **Live reporter.** Hosted games on the public player get a small reporter (`?mazaa_live=1` locally; written into `index.html` on the CDN). It reports load, uncaught errors and failed files, with at most 20 messages. The player forwards up to 5 distinct errors per page view to `POST /api/games/:id/issues` (`source: "auto"`).
2. **Load-failure screen** (`GamePlayer.tsx`). It appears if the game hasn't loaded after 30 s, or if the frame loaded but the reporter never started (for example a 404 page). It offers Try again and Report a problem, and auto-sends `load-failed`.
3. **Report a problem** (the flag button). The player picks a reason and can add a note. No login is needed.

Issues are grouped: build IDs, query strings and line numbers are stripped first, so the same error from every player matches one row. Admins handle them in `/admin/issues`, and the dashboard shows the open count.

---

## 15. File storage: local disk or Cloudflare R2 + CDN

All storage code is in `backend/src/utils/storage.ts`. **MongoDB only stores URLs**, never files.

| `STORAGE_DRIVER` | Files live in | Served by |
|---|---|---|
| `local` (default) | `backend/uploads/` | Express `/uploads/...`. Reporters are injected per request by `qaInject` |
| `r2` | R2 bucket `mazaagames` | Custom domains through the Cloudflare CDN. Reporters are **written into the HTML at upload time** |

Bucket layout:
```
games/<buildId>/...                        one folder per build, never modified
games/<buildId>/<dir>/__mazaa-qa.html      entry page with the QA reporter
media/<uuid>.<ext>                         images
media/videos/<uuid>.<ext>                  trailers
```
- `Cache-Control`: 1 year `immutable` for build files, 5 min for HTML, `no-store` for the QA page. `Content-Encoding` is set for `.br`/`.gz`.
- `/recheck` on R2 downloads the build to a temp folder, checks it there, then deletes the temp folder. Deleting or replacing a build deletes its `games/<buildId>/` prefix.
- **One-time R2 setup** (full steps in `PROJECT_GUIDE.md` §1):
  1. Create the bucket.
  2. Attach the `cdn.` and `games.` custom domains.
  3. Add the CORS rule: `AllowedOrigins ["*"]`, `GET`/`HEAD`.
  4. Create a scoped API token.
  5. Fill in `.env` and run `npm run check-r2`.
  6. Add a Cloudflare **Cache Rule** (eligible for cache, Edge TTL = use cache-control header) and set **Browser Cache TTL = Respect Existing Headers**.
  7. Run `npm run migrate-to-r2 -- --apply`.
  8. Check that `cf-cache-status: HIT` shows on the second request.
- Testing on the `r2.dev` URL is allowed, but it is rate-limited. When moving to the custom domains, run `npm run rewrite-r2-urls` (dry run), then add `-- --apply`, then turn r2.dev off.
- Files on local disk from before the switch keep working, because Express still serves `/uploads`.

---

## 16. Backend scripts (`npm run …`)

| Script | What it does |
|---|---|
| `dev` | nodemon + ts-node |
| `build` / `start` | tsc → `dist/`, then run |
| `seed` | Loads sample data (`src/scripts/seed.ts`). ⚠️ Writes to whatever DB `MONGODB_URI` points at |
| `create-admin -- <email> <password> [username]` | Creates or promotes an admin |
| `cleanup-uploads [-- --apply]` | Lists (or deletes) unused files on disk and in the bucket. Files under 24 h old are always kept |
| `check-r2` | Tests the R2 token, public URL, Cache-Control and CORS with a temporary file. No DB access |
| `migrate-to-r2 [-- --apply]` | Copies local uploads to R2 and rewrites their URLs in games/submissions/categories |
| `rewrite-r2-urls [-- --apply] [--from=https://old-host]` | Rewrites saved r2.dev URLs to the custom domains |
| `rename-qa-pages [-- --apply]` | Copies `__mythri-qa.html` to `__mazaa-qa.html` for builds uploaded before the rename. Running it again copies nothing |

Frontend: `dev`, `dev:https`, `build`, `start`, `lint`.

---

## 17. Ads (AdSense)

- The script is loaded in `app/layout.tsx` only when `NEXT_PUBLIC_ADSENSE_CLIENT_ID` is set.
- `AdSlot.tsx` renders a unit, or nothing if there is no client ID or ad unit ID (`hasAd()` tells a page to leave out the space too). `HomeAd.tsx` places the home page unit.
- **Income per game** (`backend/src/utils/adIncome.ts`): on game pages `AdSlot` counts ads that were really seen (`GameDay.ads`). Every 6 hours the API reads the income of the game pages' ad units from AdSense (last 35 finished days) and splits each day by ads seen (`GameDay.adMicros`, `AdIncome`). Developers see it as an estimate; it only counts after an admin saves the month in `/earnings`. Off until the `ADSENSE_` settings are in `backend/.env` (`npm run connect-adsense`)
- `frontend/public/ads.txt` must contain the real publisher line before AdSense goes live.

---

## 18. Gotchas and things that will bite you

- ⚠️ **Dev uses the real Atlas cluster.** Every local test (sign-ups, uploads, seed) writes production-like data. **Clean up what you create.** There is no separate test DB yet.
- **Next.js 16 is not the Next.js you know.** Check the bundled docs in `node_modules/next/dist/docs/` before using framework APIs.
- **Keep the legacy `mythri` fallbacks** listed in section 2 until all old builds are gone, or old games will look broken.
- **Root-relative asset paths in game builds fail the check** on purpose, because games are served from a subfolder. Tell developers to use `./` (Vite: `base: "./"`).
- **Route order in `backend/src/index.ts` matters** (`/uploads/games` before CORS, `/api/admin/submissions` before `/api/admin`).
- **Cloudflare caches nothing for HTML by default.** Without the Cache Rule and "Respect Existing Headers", players see stale `index.html` for hours.
- **QA results are tied to the build folder.** Any new upload forces a re-test.
- **Frontend admin/developer guards are client-side only.** Always enforce permissions in the API.
- **Windows line endings:** git warns LF→CRLF on backend files. That is harmless, but keep editors consistent.
- `.gitignore` ignores `.claude/` (local Claude Code settings) and a file named `PROJECT_GUIDE` (no extension). `PROJECT_GUIDE.md` itself **is** tracked.
- Secrets live only in `backend/.env` and `frontend/.env.local`. Never commit them or paste them into tickets.

---

## 19. Current state and work in progress

As of 2026-12-21, on branch `master`. Commit history:
```
fcb2a26 Rebrand frontend to Mazaa Games and redesign home page
af0c6d5 Add R2 check and r2.dev URL rewrite scripts, project guide
73dfb6d Add R2/CDN storage, game issue reports and upload cleanup
91044b9 Add developer portal, game moderation and admin panel redesign
e76891f Restructure into frontend/ + backend/ monorepo
```
**Uncommitted changes in the working tree:**
- The full rename from `mythri` to `mazaa`: the user-facing strings, the reporter flags and messages, the QA page name, temp file names, the localStorage dial key, the package names and the docs (see section 2). Ready to commit.
- Before or right after deploying the rename, run `npm run rename-qa-pages -- --apply` in `backend/`. Otherwise the QA tool can't open games uploaded before the rename.
- `.gitignore`: added `PROJECT_GUIDE`.
- New, untracked:
  - `frontend/app/animation-demo/`: a temporary animation comparison page (delete it after choosing an animation)
  - `frontend/public/brand/mazaa-games-full-logo.gif`
  - `frontend/public/d85b64a5-aa5c-44ec-8d68-fae8550a0376.mp4`: an unnamed video; not referenced in code yet. Rename it or remove it
- Storage: R2 support is built. Check `.env` to see whether production is on `local` or `r2`, and whether the custom domains are live.

---

## 20. Roadmap / next steps

**Testing and quality**
- Playwright end-to-end tests for: developer flow (create → upload → test → submit), admin flow (review → approve → appears in the catalogue), login
- Unit tests for `buildCheck`, `evaluateQa`, `submitBlockers`, using fixture ZIPs
- CI (GitHub Actions) running lint, type-check and tests
- A separate test database

**Developer upload**
- QA runs per device, with a run required for each supported device
- An automated headless (Playwright) load test after upload
- Detecting audio that keeps playing while the tab is hidden
- Build version history and rollback
- Notifications (email/in-app) for status changes and messages
- Showing developers the issues reported on their own games
- Alerts when `load-failed` reports spike

**Platform**
- Presigned direct-to-bucket ZIP uploads
- Compressing trailers (ffmpeg)
- A separate games domain for isolation
- Rate-limiting the login and upload endpoints
- Developer analytics: likes (plays, play time and earnings are done)

**Cleanup**
- Choose the dial pop-up animation and delete `/animation-demo`
- Resolve the stray `.mp4` in `public/`
- Commit the rebrand string changes
- Replace the default Next.js `frontend/README.md`

---

## 21. Quick task cookbook

- **Add an API route:** add it to the right file in `backend/src/routes/`, wrap it in `asyncHandler`, guard it with `protect`/`adminOnly`/`developerOnly`, then add a method to `frontend/lib/api.ts` and a type in `frontend/types/index.ts`.
- **Add a field to games:** update `models/Game.ts`. If developers supply it, also update `models/Submission.ts`, `applyDetails` and `publishSubmission` in `utils/submissions.ts`. Then update the frontend types and `AdminGameForm.tsx`, plus the developer details form.
- **Add a build check:** add it to `runBuildChecks` in `utils/buildCheck.ts`, using the pass/warn/fail/info result helper. Use `fail` only for things that would actually break or harm players.
- **Add a QA rule:** change `evaluateQa` in `utils/submissions.ts` (the server decides). If it needs new data, extend the reporter in `utils/qaInject.ts` and the `qa` schema.
- **Make someone an admin:** run `npm run create-admin -- <email> <password>`, or use `/admin/users`.
- **Debug a game that won't load:**
  1. Open `/admin/issues`.
  2. Run the QA tool on the submission and read its log.
  3. Run `curl -I` on the build URL to check Content-Type, Content-Encoding and CORS.
  4. On the CDN, check `cf-cache-status`.
- **Free up storage:** run `npm run cleanup-uploads`, review the list, then run it again with `-- --apply`.
