# FitPro — Remaining Tasks & Status

Last audited: 2026-12-27

## Recently Completed (No Longer Remaining)
- [x] **Real-Time Trainer ↔ Client Chat (`@ably/pubsub-server` + `@ably/pubsub-device` + MongoDB + Cloudinary)** — live messages, typing, Online presence, read ticks, soft-delete (`status: 'deleted'`), voice notes, photo/video uploads, SSRF-guarded link previews, Workout/Diet Plan cards, participant security guard.
- [x] **Self-Guided Client Portal** — works with or without a trainer (workout/meal logging, swap modal, barcode scanner, activity, goals/streaks/reminders, recipes, classes, timers, progress & PRs).
- [x] **Trainer Website Builder & Multi-Tenant `apps/trainerWeb`** — 4 templates (`@fitpro/site-templates`), logo/cover upload, subdomain search & suggestions, `/site/preview` draft preview, `*.localhost:3001` / `*.<rootDomain>` hosting, 30-day `slugHistory` `308` redirects, SEO metadata/`robots.txt`/`sitemap.xml`.
- [x] **Trainer Leads Pipeline** — live `GET /trainers/leads`, `PATCH /trainers/leads/:id`, WhatsApp links, invite-from-lead flow (`MOCK_LEADS` removed).
- [x] **2-Column Trainer Plan Builders** — both Workout and Diet editors redesigned with sticky right-hand Exercise / IFCT Food libraries.
- [x] **Standalone Admin Panel (`apps/admin`)** — code-split Vite/React app for users, trainers, clients, and media management (32 exercises & 4 recipes have images + YouTube videos).
- [x] **Cloudinary & Ably Dev Env** — `ABLY_API_KEY` and `CLOUDINARY_*` configured in `apps/api/.env`; `MONGODB_URI` & `CLERK_SECRET_KEY` in root `.env`.
- [x] **Stale `apps/trainerWeb/src/app/_sites` removed.**
- [x] **Mobile App (`apps/mobile`) — Expo SDK 58 Upgrade & Phases 0–2 Client UI Rollout** — Upgraded to Expo `~58.1.5` / React `19.3.0` / RN `0.88.2` (`expo-audio` & `expo-video`, `metro.config.js`, `assets/`); built Auth (Google, Email+Password, Email OTP, Phone OTP), invite deep links, 3-step intake, trainer setup, floating pill bottom bar (Expo Router 58 `emitter` + `navigateToTab` fix), all Client tabs + stack screens (Today emerald hero card, Workout Hub & Active Player, Diet + `MacroDonutRing` + Barcode scanner, Recipes, Classes, Exercises, Timers, Progress/PRs/Photos, Check-in, Activity, Goals/DPDP, multi-day Workout & Diet plan builders, Screen 12 Chat UI preview), 18 bundled studio images, core RN animations, and SVG vector art. Saved all 9 Nano Banana Client design sheets in `docs/mobileclientscreens/` + `docs/clientmobilescreens.md` and flow in `docs/mobileappflow.md` (`check-types` & Android export verified).
- [x] **Mobile App (`apps/mobile`) — Phase 3 Real-Time Ably v3 Chat (Verified on Device)** — Installed `@ably/pubsub-device@3.4.1`, implemented `useMobileRealtimeChat.ts` (MAU v3 TokenRequest, `40160` auto-authorize, presence, typing, read ticks, soft-delete, cursor pagination) & `useUnreadInboxSync.ts`, built `expo-audio` mono AAC voice note recorder/player (`1×`/`1.5×`), Cloudinary photo (`≤10 MB`) & video (`≤100 MB`) upload via Expo SDK 58 native `expo-file-system` `File.upload()` (`UploadType.MULTIPART`, fixing WinterCG `FormDataPart`), `expo-video` modal player, link previews, `SharePlanSheet` for both **Trainer** (`assignToClient` toggle) and **Client** (view-only own/assigned plan sharing with strict API ownership check), live Client chat tab (hides floating pill dock while keyboard is open), live Trainer chat inbox + full-screen `chat-thread` stack screen. Verified live on Android phone (`API_TEST=21/21`, `TSC_EXIT=0`).

---

## 1. High-Value Product Features Remaining
- [ ] **Trainer Plans, Packages & Billing:** Coaching package tiers, pricing plans, client subscriptions, and Razorpay/Stripe payment tracking.
- [ ] **Grocery List Export:** Aggregate ingredients across a weekly diet plan's `days[]` into a checkable/exportable shopping list.
- [ ] **Trainer Marketplace ("Find a Coach"):** Let self-guided clients (no assigned trainer) browse trainers and request/hire one.
- [ ] **Assigned Plan `endDate`:** Add `endDate` / date-range overlap support alongside `startDate` + `isActive` on workout and diet assignments.
- [ ] **Trainer View of Client Progress Photos:** Replace placeholder text in `apps/web/app/(dashboard)/clients/[id]/page.tsx` (`"Signed R2/S3 progress photo comparisons will load here."`) with live Cloudinary progress photos.
- [ ] **Mobile App (`apps/mobile`) — Remaining Phases & Designs:**
  - [ ] **Trainer Mobile UI Designs (Nano Banana, Obsidian-Forest `#0B1915` / `#0D8075`):** Retried on 2026-12-30 at 20:13 IST; earlier `429` quota is cleared, but `gemini-nano-banana-3` returned transient `HTTP 503 UNAVAILABLE` ("No capacity available on the server"). Retry when server capacity is available. Planned 7 sheets: `00-trainer-ux-wireframe-flow`, `01-02-trainer-setup-and-dashboard`, `03-04-clients-roster-and-invite-modal`, `05-06-client-detail-checkins-and-photos`, `07-08-trainer-chat-inbox-and-share-plan`, `09-10-leads-pipeline-and-lead-detail`, `11-12-more-templates-and-site-settings` → save to `docs/mobiletrainerscreens/` + `docs/trainermobilescreens.md`.
  - [ ] **Live Device Verification (Client & Auth):** Confirm Expo Go SDK 58 Google Sign-In redirect (`exp://...` allowlisted in Clerk Dashboard → Native Apps / Redirect URLs) and finish verifying remaining Client tabs & stack screens on Android physical phone.
  - [ ] **Phase 4 — Full Trainer Companion (`(trainer)`):** Implement Clients roster/detail/invite/feedback/photos, Leads pipeline, and quick Template assignment matching the Obsidian-Forest designs.
  - [ ] **Phase 5 — Expo Push & Release:** Add `expoPushTokens[]` on `UserModel`, `POST/DELETE /notifications/register-token` & `unregister-token`, `check_in_submitted` & `check_in_feedback` to `NotificationType`, local reminder sync, and `eas.json`.
  - [ ] **Optional Cleanup:** Migrate deprecated `@clerk/clerk-expo` → `@clerk/expo` (Core 3) when ready.

---

## 2. Backend, Security & Platform Gaps
- [ ] **Notifications Module & Delivery Worker:** `apps/api/src/modules/notifications/` currently only has `notification.model.ts` — add API routes + Expo Push / Web Push / WhatsApp / Email delivery (including offline/background chat alerts).
- [ ] **Public Lead Rate Limiting:** Add IP + slug rate limiting (e.g. `express-rate-limit`) to `POST /api/v1/trainers/public/:slug/leads`.
- [ ] **Custom Domain Automation (Phase 2):** Build Custom Domain UI, automated DNS TXT/CNAME verification & SSL provisioning, and dynamic custom-domain CORS / same-origin lead proxy (see `docs/remaningtrainerwebsite.md`).
- [ ] **Admin Site Templates Management:** Add `/api/v1/admin/site-templates` CRUD + `SiteTemplatesPage.tsx` in `apps/admin`.
- [ ] **Live Sidebar Unread Badge Push:** Subscribe `DashboardShell.tsx` to Ably `user:<id>` so the **Messages** badge ticks up while idle on other routes.
- [ ] **Per-Food Unique Photos:** All 31 IFCT foods currently share 7 category studio photos (individual photos can be uploaded via `apps/admin`).
- [ ] **E2E / Integration Tests:** Add Playwright E2E and MongoDB integration tests beyond the current `21/21` unit tests.

---

## 3. Manual & Production Deployment Steps
- [ ] **Set `REVALIDATION_SECRET`** (matching value in both `apps/api` and `apps/trainerWeb`).
- [ ] **Production domain cutover:** Configure `ROOT_DOMAIN`, `TRAINER_WEB_URL`, `NEXT_PUBLIC_ROOT_DOMAIN`, `NEXT_PUBLIC_TRAINER_WEB_URL`, `TRAINER_WEB_REDIRECT=true`, `ADMIN_URL`, `NEXT_PUBLIC_ADMIN_URL`, wildcard DNS `*.yourdomain.com` + TLS, and Clerk allowed origins for prod web/admin domains.
- [ ] **ESLint in `apps/web`:** Run `pnpm --filter @fitpro/web add -D eslint eslint-config-next` if you want `next lint` enabled.
- [ ] **Resolve `pnpm-workspace.yaml` build-script warnings:** Run `pnpm approve-builds` interactively.
