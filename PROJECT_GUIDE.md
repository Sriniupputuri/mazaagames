# Mazaa Games: Project Guide

This guide covers:

1. Which tools and libraries the project uses, and what each one does
2. How the whole system fits together
3. **How a developer uploads a game and how testing works**, step by step
4. How moderation (admin review) works
5. What to build next

---

## 1. Tools and libraries

### Project layout: three frontends + one backend

The website is split into three separate Next.js apps, each deployed on its own subdomain, plus the code they share. They live in one npm workspace (root `package.json`), so a single `npm install` at the root sets up all of them.

| Folder | App | Dev URL | Live URL (planned) |
|---|---|---|---|
| `frontend/` | Player site: home, games, profile, info pages | http://localhost:3000 | mazaagames.com |
| `developer/` | Developer portal: My Games, game overview, upload/test/submit, sign-in | http://localhost:3001 | developer.mazaagames.com |
| `admin/` | Admin panel: dashboard, submissions, games, issues, categories, users | http://localhost:3002 | admin.mazaagames.com |
| `shared/` | `@mazaa/shared`: API client (`lib/api.ts`), types, `AuthContext`, sign-in card and buttons, dev UI + QA tool, backgrounds, global stylesheet (`styles/globals.css`), cross-app URLs (`lib/urls.ts`) | — | — |
| `backend/` | Express API (its own npm project, not in the workspace) | http://localhost:5000 | api.mazaagames.com |

- Import shared code as `@mazaa/shared/...` (for example `@mazaa/shared/lib/api`). Each app's `next.config.ts` has `transpilePackages: ["@mazaa/shared"]`, and each app's `app/globals.css` imports the shared stylesheet.
- Links between apps must be absolute: use `siteUrl()`, `DEVELOPER_URL` and `ADMIN_URL` from `@mazaa/shared/lib/urls`. They read `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_DEVELOPER_URL` and `NEXT_PUBLIC_ADMIN_URL`, which default to the localhost ports above.
- Each app has its own sign-in, because the login token is kept in `localStorage`, which is per domain. The player site redirects old `/developer/...` and `/admin/...` links to the new apps.
- The backend's CORS list allows all three: set `FRONTEND_URL`, `DEVELOPER_URL` and `ADMIN_URL` in `backend/.env`.
- Discord, Google and Facebook sign-in must list each app's origin (Discord: `<origin>/auth/discord/callback`) in their developer consoles.

### Frontend (`frontend/`)

| Tool | Version | Used for |
|---|---|---|
| **Next.js** (App Router) | 16.2.9 | The website: pages in `frontend/app/` (home, games, developer portal, admin panel, login, profile, blog and others) |
| **React** | 19.2.4 | UI components in `frontend/components/` |
| **TypeScript** | 5 | Type safety. Shared types are in `frontend/types/` |
| **Tailwind CSS** (via `@tailwindcss/postcss`) | 4 | Styling. Global theme and animations are in `frontend/app/globals.css` |
| **@iconify/react** | 6 | Icons |
| **ESLint** + `eslint-config-next` | 9 | Linting (`npm run lint`) |
| **Playwright** | 1.61 | Installed as a dev dependency for browser testing. No test suite has been written yet (see section 6) |

Other frontend pieces:
- `frontend/lib/api.ts` is the single API client. It calls the backend at `NEXT_PUBLIC_API_URL` (default `http://localhost:5000`) and sends the JWT that is stored in `localStorage` under `mg_token`.
- Social sign-in uses Google, Facebook and Discord (`GoogleSignInButton`, `FacebookSignInButton`, `DiscordSignInButton`).
- Ads use Google AdSense (`AdSlot.tsx`, `NEXT_PUBLIC_ADSENSE_CLIENT_ID`).
- `npm run dev:https` runs Next.js over HTTPS on localhost, because Facebook Login requires HTTPS.

### Backend (`backend/`)

| Tool | Used for |
|---|---|
| **Node.js + Express 4** | REST API (`backend/src/index.ts`, routes in `backend/src/routes/`) |
| **TypeScript** + **ts-node** + **nodemon** | Development server that reloads on change (`npm run dev`) |
| **MongoDB Atlas** + **Mongoose 8** | Database. Models: `User`, `Game`, `Category`, `Submission` (`backend/src/models/`) |
| **jsonwebtoken** | Login tokens (JWT). Checked by the `protect` middleware |
| **bcryptjs** | Password hashing |
| **express-validator** | Validating request bodies (auth, games, categories) |
| **multer** | File uploads: images (5 MB, JPEG/PNG/WEBP/GIF), preview videos (100 MB, MP4/WEBM/OGG/MOV), game ZIPs (300 MB) |
| **yauzl** | Safe extraction of game ZIP files |
| **@aws-sdk/client-s3** + **mime-types** | Uploading builds and media to Cloudflare R2 (S3 API) with the right headers |
| **cors** | Cross-origin rules. The API only accepts the frontend origin; uploaded game files are open to any origin |
| **dotenv** | Loads `backend/.env` (`MONGODB_URI`, `JWT_SECRET`, OAuth keys, `PORT`) |

Backend scripts:
- `npm run seed` loads sample data (`src/scripts/seed.ts`).
- `npm run create-admin -- <email> <password> [username]` creates an admin account, or promotes an existing user to admin.
- `npm run cleanup-uploads` lists uploaded files, on disk and in the R2 bucket, that no game, submission or category uses any more. Add `-- --apply` to delete them. Files from the last 24 hours are always kept.
- `npm run check-r2` tests the R2 setup without touching the database: it uploads a small file with the API token, downloads it from the public URL, checks its Cache-Control and CORS headers, then deletes it.
- `npm run rename-qa-pages` copies each old `__mythri-qa.html` in the bucket to `__mazaa-qa.html`, for builds uploaded before the site was renamed from Mythri to Mazaa. It does a dry run by default; add `-- --apply` to copy.
- `npm run migrate-to-r2` copies files still on local disk to the R2 bucket and rewrites their URLs. It does a dry run by default; add `-- --apply` to copy and update.

**Where uploads are stored:** game ZIPs are **not** kept, and nothing is stored in MongoDB except URLs and check/test reports, which take a few KB. Each ZIP is extracted to `backend/uploads/games/<uuid>/` and the ZIP itself is deleted right after. What happens next depends on `STORAGE_DRIVER` (see *File storage: local or R2 + CDN* below). A daily job (`utils/cleanupUploads.ts`) finds unused uploads, on disk and in the bucket: by default it only logs them (`UPLOAD_CLEANUP=dry`). Set `UPLOAD_CLEANUP=on` in `backend/.env` to let it delete them, or `off` to disable it.

### File storage: local or R2 + CDN

All storage code is in `backend/src/utils/storage.ts`.

| `STORAGE_DRIVER` | Where files live | Who serves them |
|---|---|---|
| `local` (default) | `backend/uploads/` on the API server | Express (`/uploads/...`) |
| `r2` | A Cloudflare R2 bucket (any S3-compatible bucket works) | The bucket's custom domains, through Cloudflare's CDN |

**Bucket layout (R2):**
```
games/<buildId>/...                 one folder per uploaded build, never changed after upload
games/<buildId>/<dir>/__mazaa-qa.html    the entry page with the QA reporter added
media/<uuid>.<ext>                  thumbnails and other images
media/videos/<uuid>.<ext>           preview trailers
```

**How an upload works with R2:**
1. The ZIP is extracted to `uploads/games/<buildId>/` and the build checks run on it, as before.
2. `publishBuild` uploads every file, then deletes the local folder. Each file gets:
   - its `Content-Type`
   - `Content-Encoding` for `.br`/`.gz` files
   - `Cache-Control`: one year `immutable`, 5 minutes for HTML, `no-store` for the QA page
3. A CDN serves files exactly as stored, so the error reporters are written into the HTML at upload time instead of being added on each request (`qaInject`):
   - `index.html` gets the live reporter.
   - `__mazaa-qa.html` gets the QA reporter.

   The frontend picks the right URL in `frontend/lib/gameUrls.ts`.
4. Re-running the checks (`/recheck`) downloads the build to a temp folder, checks it there, then deletes the temp folder.
5. Deleting or replacing a build deletes its `games/<buildId>/` prefix in the bucket.

**Setting up R2 (one time):**
1. In the Cloudflare dashboard, go to **R2**, **Create bucket**, and name it `mazaagames`.
2. Under **Settings → Custom Domains**, connect two domains to the bucket: `cdn.<your-domain>` (media) and `games.<your-domain>` (games). The domain must be on Cloudflare. Requests to these domains go through Cloudflare's CDN cache. The `r2.dev` URL is rate-limited and only for testing.
3. Under **Settings → CORS policy**, add this rule. Games load their own scripts as `crossorigin`, and inside the sandboxed iframe the request's origin is `null`.
   ```json
   [{ "AllowedOrigins": ["*"], "AllowedMethods": ["GET", "HEAD"], "AllowedHeaders": ["*"], "MaxAgeSeconds": 86400 }]
   ```
4. Under **R2 → Manage API tokens**, create a token with **Object Read & Write** on this bucket only. Copy the Access Key ID, the Secret Access Key and the Account ID.
5. In `backend/.env`, set:
   - `STORAGE_DRIVER=r2`
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
   - `MEDIA_PUBLIC_URL=https://cdn.<your-domain>`
   - `GAMES_PUBLIC_URL=https://games.<your-domain>`

   The server refuses to start if any of these are missing.

   Then run `npm run check-r2` to test the token, the public URL and the CORS policy before restarting the backend.

   **Testing before the domain is ready:** in the bucket's **Settings → Public access**, turn on the **r2.dev URL** and set `MEDIA_PUBLIC_URL` to it (for example `https://pub-<id>.r2.dev`). Leave `GAMES_PUBLIC_URL` empty and games use the same address. Cloudflare rate-limits r2.dev, so switch to the custom domains before launch.

   **Switching from r2.dev to the custom domains:** anything uploaded while testing has the r2.dev address saved in the database. The files stay in the bucket, so only the saved addresses need to change:
   1. Set `MEDIA_PUBLIC_URL` and `GAMES_PUBLIC_URL` to the custom domains (each only once in `backend/.env`), run `npm run check-r2` and restart the backend.
   2. `npm run rewrite-r2-urls` is a dry run. It lists the documents in `games`, `submissions` and `categories` that would change, and checks that each new URL loads from the custom domain.
   3. `npm run rewrite-r2-urls -- --apply` updates them. Running it again finds nothing to change. To rewrite another old address instead of `*.r2.dev`, add `--from=https://old-host`.
   4. Turn off the r2.dev URL in the bucket's **Settings**. It then answers `401`.
6. Add a Cache Rule so Cloudflare caches HTML too. By default it caches files such as `.js`, `.wasm` and images by extension, but not `.html`. In the dashboard, open your domain → **Caching → Cache Rules** → **Create rule**:
   - **When incoming requests match:** hostname equals `games.<your-domain>` OR hostname equals `cdn.<your-domain>`
   - **Cache eligibility:** Eligible for cache
   - **Edge TTL:** Use cache-control header if present

   The backend already sets `Cache-Control` on every object (see step 2 of "How an upload works with R2"). With this rule, Cloudflare follows those headers: build files are cached for a year, `index.html` for 5 minutes, and `__mazaa-qa.html` is never cached.

   Also set **Caching → Configuration → Browser Cache TTL** to **Respect Existing Headers**. Otherwise Cloudflare sends browsers a 4-hour `max-age` on `index.html` in place of the 5 minutes, and players keep an old build for hours after an update.
7. Move the existing uploads:
   - `npm run migrate-to-r2` lists what it would copy and which documents it would change.
   - `npm run migrate-to-r2 -- --apply` copies the files and rewrites the URLs in `games`, `submissions` and `categories`.

   The local copies are kept. The cleanup job deletes them once nothing points at them and they are more than 24 hours old.
8. Check that a file came from the cache: run `curl -sI https://games.<your-domain>/games/<id>/index.html` twice. The second response shows `cf-cache-status: HIT`. If it shows `DYNAMIC`, the Cache Rule from step 6 is missing or doesn't match the hostname.

Files uploaded before the switch keep working, because Express still serves `/uploads/` until they are migrated.

> ⚠️ The dev backend talks to the **real Atlas cluster**. Clean up any test data you create.

---

## 2. Architecture

```
 Browser (Next.js, :3000)
   │  fetch + Bearer JWT
   ▼
 Express API (:5000) ──── MongoDB Atlas
   │
   └── /uploads/…           static files on disk (backend/uploads/)
         ├── <uuid>.png       thumbnails
         ├── videos/…         preview trailers
         └── games/<uuid>/    extracted game builds (index.html + assets)
```

**Roles** (`User.role`):
- `user`: a player. Can like, favourite and keep play history.
- `developer`: can also submit games through the developer portal (`/developer`). Any user becomes one through `POST /api/developer/become`.
- `admin`: can do everything, including moderation (`/admin`).

**Main API groups:**

| Prefix | Purpose |
|---|---|
| `/api/auth` | Register, login, Google, Facebook and Discord sign-in, `/me` |
| `/api/games` | Public catalogue, likes and dislikes. Admins can create, edit and delete games |
| `/api/users` | Profile, favourites, history |
| `/api/categories` | Category list. Admins can change it |
| `/api/developer` | The developer portal: submissions, build upload, tests, submitting for review |
| `/api/admin/submissions` | The moderation queue |
| `/api/admin` | Dashboard stats, games, users, direct uploads |

---

## 3. How a developer uploads a game, and how testing works

A developer's game is a **Submission** (`backend/src/models/Submission.ts`). The page at `/developer/submissions/[id]` takes the developer through four steps: **1. Details → 2. Build → 3. Test → 4. Submit**.

### Step 1: Details
The developer fills in the title, a description (at least 20 characters), how to play, engine, category, thumbnail, supported devices, languages, orientation, features, tags, size, preview video, audience and publisher.
- `PUT /api/developer/submissions/:id`
- The server keeps only the fields it allows (`applyDetails`) and checks each value against fixed lists (engines, devices, features).

### Step 2: Build upload and the automated build check
The developer uploads a **ZIP** of an HTML5 or WebGL build.
`POST /api/developer/submissions/:id/build`

**a) Safe extraction** (`backend/src/utils/gameZip.ts`)
- The ZIP is saved to a temp file, then extracted to `backend/uploads/games/<random-uuid>/`.
- Protections:
  - Unpacked size is capped at 500 MB and the file count at 5000, which guards against zip bombs.
  - Absolute paths and `..` paths are rejected.
  - Symlinks are skipped.
  - `__MACOSX` and `.DS_Store` are dropped.
- The upload must contain an `index.html`. The shallowest one is used as the entry point.
- If anything fails, the partly extracted folder is deleted.

**b) Static build check** (`backend/src/utils/buildCheck.ts`)
This check **only reads the files; it never runs the game.** Each check returns `pass`, `warn`, `fail` or `info`:

| # | Check | Fail / warn rule |
|---|---|---|
| 1 | `index.html` at the ZIP root | warn if it is inside a subfolder |
| 2 | Build size | fail if over 300 MB, warn if over 100 MB. Any single file over 50 MB is also a warn |
| 3 | File names | warn on spaces or non-Latin characters |
| 4 | Executables / server code | fail on `.exe/.dll/.apk/.jar…`, warn on `.php/.py/.sh…` |
| 5 | Dev junk | warn on `.map`, `node_modules/`, `.git/`, `.vscode/`, `.DS_Store` |
| 6 | Root-relative paths (`/assets/…`) | **fail**, because games are served from a subfolder and these paths would 404. Use `./` paths (for example, Vite `base: "./"`) |
| 7 | Missing referenced files | fail for a missing `<script>` or stylesheet, warn for other missing files |
| 8 | External resources | warn if files load from other servers. Known game SDKs (Playgama, CrazyGames, Poki, GameDistribution, Yandex, Facebook) are allowed |
| 9 | Third-party ads and trackers | warn for GTM, Google Analytics, AdSense, DoubleClick, IMA, Facebook Pixel, GameAnalytics |
| 10 | Malicious code | **fail** on crypto miners (Coinhive, CryptoNight and others) |
| 11 | Mobile viewport meta tag | warn if missing |
| 12 | Playgama Bridge config | warn if the Bridge SDK is used without `playgama-bridge-config.json` |
| 13 | Brotli `.br` files | info: test these over HTTPS |
| 14 | Engine detection | info: Unity, Godot, Construct 3, GameMaker, Cocos, Defold, Phaser, PixiJS, Three.js, Babylon.js |

The overall `checkStatus` is `fail` if any check failed, `warn` if any check warned, and `pass` otherwise. **A build with a `fail` status cannot be submitted.**

Uploading a new build deletes the old build folder (unless the live game still uses it) and **clears the previous test result**, so the new build must be tested again.
The developer can re-run the checks without uploading again: `POST /api/developer/submissions/:id/recheck`.

### Step 3: In-browser game test (QA tool)
Component: `frontend/components/dev/QaTool.tsx`. Server side: `backend/src/utils/qaInject.ts` and `evaluateQa` in `backend/src/utils/submissions.ts`.

How it works:

1. The developer picks a device frame: Desktop 1280×720, Laptop 1024×640, Tablet 820×1180, Phone portrait 390×844 or Phone landscape 844×390. Then they click **Start test**.
2. The game loads in a sandboxed **iframe** at `build.url?mazaa_qa=1`.
3. Because of `?mazaa_qa=1`, the backend middleware `qaInject` adds a small **reporter script** at the top of the game's `<head>`. The game runs on a different origin from the portal, so this script is the only way to see inside it. Normal players never get the script.
4. The reporter sends events to the QA page with `postMessage`:
   - `js-error`: uncaught errors and unhandled promise rejections
   - `resource-error`: failed `<script>`, `<img>` and other loads, failed `fetch` calls and failed XHR requests
   - `console`: `console.error` and `console.warn` output
   - `load`, `dom-ready`, and the number of `canvas` elements
   - `perf`: FPS and JS heap memory, every 2 seconds
   - Playgama Bridge: detected platform, `game_ready`, other `sendMessage` calls, and ad calls (`showInterstitial`, `showRewarded`, `showBanner`)
   - A game that does not use Bridge can call `window.mazaaGameReady()` to report that it is ready. The old name `window.mythriGameReady()` still works.
5. The developer plays the game: menus, a round, an ad. **Simulate tab hidden** tells the game the tab is hidden (`visibilitychange` plus `blur`/`focus`), to check that it pauses and mutes.
6. A live log and stat tiles (load time, ready signal, average FPS, peak memory, error counts) update as the game runs.
7. **Finish & save results** unlocks after about 8 seconds, or 4 seconds if the game has finished loading. It sends the measurements to `POST /api/developer/submissions/:id/qa`.
8. **The server computes the verdict.** The client only sends numbers, so it cannot mark itself as passing:

| Finding | Rule |
|---|---|
| Game loads | fail if the page never loaded |
| Load time | warn over 10 s, fail over 30 s |
| JavaScript errors | **fail** if any |
| Failed requests | warn if any |
| Console errors | warn if any |
| Frame rate | warn if the average is under 20 FPS |
| Memory | warn over 1 GB, fail over 2 GB |
| `game_ready` | warn if Bridge is loaded but `game_ready` was never sent. Info for games without Bridge |
| Ad calls | info |

The test result is tied to the build folder (`qa.buildFolder`). If the build changes during a test, saving is rejected with HTTP 409.

### Step 4: Self-check and submit
The developer must tick all 9 self-check items. These cover:
- loading in under 10 seconds
- no crashes or console errors
- controls work on every selected device
- audio pauses when the tab is hidden
- no external assets
- fair ad placement
- no debug UI
- allowed content only
- ownership rights

`POST /api/developer/submissions/:id/submit` is blocked until `submitBlockers()` returns nothing. It requires:
- all required details
- a build whose check status is not `fail`
- **a test run on the current build that did not `fail`**
- every self-check item ticked

While a submission is in the `submitted` state, the developer can withdraw it (`/withdraw`) and edit it again.

---

## 4. Moderation (admin side)

Status flow:

```
draft ──submit──▶ submitted ──review──▶ in_review ──▶ approved  (published as a Game)
  ▲                  │                     ├──────▶ changes_requested ──edit──▶ draft
  └────withdraw──────┘                     └──────▶ rejected ──edit──▶ draft
```

- Queue: `/admin/submissions`, which lists `submitted` and `in_review` submissions. Drafts stay private to the developer.
- **Review** (`/review`): the admin claims the submission and it moves to `in_review`.
- On the review page, the admin sees the build checks, the developer's saved test result, and the **same QA tool** in view-only mode, so they can play the game themselves.
- **The reviewer must test the build before approving.** Approve stays disabled until the admin has played the game in the QA tool for at least 8 seconds after it loaded, or ticks *"I played this build myself in another tab"*. The server rejects an approval without `reviewerTested: "qa" | "manual"` and records which one was used in the history.
- The admin can re-run the build checks (`/recheck`).
- **Approve** (`/approve`):
  - Creates the public `Game`, or updates the existing one, with a unique slug.
  - The admin can change the category and mark the game as featured.
  - A build that failed its checks can only be approved with **override** ticked.
  - When an update is approved, the old build folder is deleted.
- **Request changes** and **Reject** both require a message to the developer.
- Each submission has a **message thread** and a **history log** that both sides can see.
- If a developer edits a game that is already live, its submission goes back to `draft`. The live game keeps its current build until the update is approved.

Admins can also add a game directly (`/admin/games` → `POST /api/admin/upload-game`). That upload runs the **same automated build check** as developer uploads, and the form shows the results. A build that fails is discarded, unless the admin clicks **Upload anyway**, which re-sends it with `?force=1`.

---

## 4b. Live games: load failures and problem reports

Once a game is live, problems are caught in three ways:

1. **Live error reporter (hosted games only).** The public player loads games from `/uploads/games/` with `?mazaa_live=1`. The backend (`qaInject.ts`) then adds a tiny script that only reports the page load, uncaught errors and files that failed to load. It sends at most 20 messages. The player passes up to 5 distinct errors per page view to `POST /api/games/:id/issues` (`source: "auto"`).
2. **"This game failed to load" screen.** `GamePlayer.tsx` shows this screen, with **Try again** and **Report a problem** buttons, in two cases:
   - the game has not loaded after 30 seconds, or
   - a hosted game's frame loaded but the reporter never started, which means the page was not the game (for example, a 404 because the build files are missing).
   Either case also sends a `load-failed` report automatically.
3. **Report a problem button** (the flag under the game). Players choose a reason (doesn't load, black screen, crashes, controls, sound, inappropriate content, other) and can add a note. No login is needed.

Reports are stored in the `GameIssue` collection:
- Identical problems are grouped into one row with a count. Build folder IDs, query strings and line numbers are stripped first, so the same error from every player matches.
- The endpoint is rate-limited per IP: 30 automatic and 5 player reports per 10 minutes.

Admins see them at **`/admin/issues`**, with filters for open/resolved and automatic/player, and can mark each one resolved. The dashboard shows a *Game issues* button with the open count. Deleting a game deletes its issues.

---

## 5. Running locally

```bash
# backend
cd backend
npm install
npm run dev          # http://localhost:5000  (needs backend/.env)

# frontends (from the project root; one install for all three)
npm install
npm run dev:web        # player site      http://localhost:3000
npm run dev:developer  # developer portal http://localhost:3001
npm run dev:admin      # admin panel      http://localhost:3002
# each app reads its own .env.local (frontend/, developer/, admin/)
```

The QA tool needs the backend to be reachable. If the log says *"reporter not connected"*, check that the API is running and that `build.url` points to it.

---

## 6. Next steps

**Testing and quality**
- [ ] Write **Playwright** end-to-end tests (Playwright is already installed). Cover the developer flow (create → upload ZIP → test → submit), the admin flow (review → approve → game appears in the catalogue), and login.
- [ ] Add unit tests for `buildCheck.ts`, `evaluateQa` and `submitBlockers`, using small fixture ZIPs (a good build, root-relative paths, a missing script, a crypto miner).
- [ ] Run lint, type-check and tests in CI (GitHub Actions) on every push.
- [ ] Use a separate test database, not Atlas production, for automated tests.

**Developer upload and testing**
- [ ] Let developers save test runs for several devices (for example, both desktop and phone) and require a run for each supported device.
- [ ] Automated headless test: run the build in Playwright on the server after upload, so a basic load and error check happens without a person.
- [ ] Detect audio still playing while the tab is hidden, instead of relying on the self-check.
- [ ] Build version history, so an admin can roll back to an earlier approved build.
- [ ] Email or in-app notifications when a submission's status changes or a new message arrives.
- [ ] Show a developer the issues reported on their own live games in the developer portal.
- [ ] Alert admins (email or Slack) when a game gets many `load-failed` reports in a short time.

**Platform**
- [x] Move uploads from local disk to object storage plus a CDN (`STORAGE_DRIVER=r2`, see section 1).
- [ ] Upload big ZIPs straight to the bucket with presigned URLs, so they don't pass through Express.
- [x] Resize thumbnails to WebP with sharp at upload time (`shrinkImage` in `backend/src/utils/uploads.ts`).
- [ ] Compress trailers with ffmpeg at upload time.
- [ ] Serve games from a separate domain (for example `games.mazaagames.com`) for stronger isolation from the main site.
- [ ] Rate-limit uploads and login endpoints.
- [ ] Developer analytics: plays, likes and play time per published game.
