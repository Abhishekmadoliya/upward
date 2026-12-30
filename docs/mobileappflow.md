# FitPro Mobile App Flow (`apps/mobile`)

> Single Expo `~52.0.0` (React Native `0.76.6`, Expo Router `~4.0.0`) app serving both **Client** (full mobile-first, coached & self-guided) and **Trainer** (on-the-go companion). **Admin** accounts are routed to a web-only notice.
>
> Last updated: 2026-12-27

---

## 1. Visual Design Systems (Strictly Separated)

| Role | Palette & Shape | Feel |
| --- | --- | --- |
| **Client (`(client)`)** | Emerald `#4ea854`, Dark Ink `#101828`, Canvas `#F4F7F5`, Workout Accent `#2563EB`, Radius `20–26px` | Soft, encouraging, fast `<30s` daily logging |
| **Trainer (`(trainer)`)** | Obsidian-Forest `#0B1915` frame, Teal `#0D8075`, Ink `#10251F`, Canvas `#F6F8F7`, Hairline `#DCE3E0`, Radius `8–12px` | Focused coaching console |

Styling uses React Native `StyleSheet` + shared tokens in `apps/mobile/src/theme/tokens.ts`, `lucide-react-native` icons (no emoji UI labels), and `react-native-svg` for rings and trend charts.

---

## 2. Entry, Auth & Role Gate

```mermaid
flowchart TD
    Root["app/_layout.tsx\nClerkProvider + SafeArea + DeepLink + Toast"] --> Gate["app/index.tsx\nGET /api/v1/me + Pending Invite + Role Gate"]

    Gate -- "Signed Out" --> SignIn["(auth)/sign-in\nEmail+Password · Email OTP · Google · Phone OTP"]
    Gate -- "Pending Invite Token" --> Accept["(auth)/accept-invite\nPOST /invites/accept"]
    Gate -- "role = null" --> RoleSelect["(auth)/role-selection\nPOST /me/role (Client | Trainer)"]
    Gate -- "role = admin" --> AdminNote["(auth)/admin-web-only\nWeb Admin Panel Notice + Sign Out"]

    RoleSelect -- "client" --> Intake["(auth)/client-intake\nPOST /clients/health-profile"]
    RoleSelect -- "trainer" --> TrainerSetup["(auth)/trainer-setup\nPUT /trainers/profile + slug check"]
    Accept --> Intake
    Intake --> ClientApp["(client) 5-Tab App"]
    TrainerSetup --> TrainerApp["(trainer) 5-Tab App"]

    Gate -- "role = client" --> ClientApp
    Gate -- "role = trainer" --> TrainerApp
```

### Deep Links
- `fitpro://invite/<token>` (and `https://.../invite/<token>`) is captured in `app/_layout.tsx`, stored in `SecureStore`, and processed automatically once signed in.
- Mismatched invite accounts (`403`) show a clear message indicating which email/phone to sign in with.

---

## 3. Client Experience — `(client)` 5 Bottom Tabs + Stack Screens

Bottom tab order: **`Today` · `Workout` · `Diet` · `Chat` · `Progress`**

### Tab 1: `Today` (`/(client)/index`)
- Date strip (`±` 7 days / Mon–Sun)
- **SVG Calorie Ring** + Protein / Carbs / Fat progress bars
- **Water quick-add** (`+250 ml` / `+500 ml` + undo/custom)
- **Workout Hero Card** (`Start Workout` / `Continue` / `Rest Day` / `Completed`)
- **Planned Meals quick-check** (1-tap `Eaten` / `Changed` / `Skipped`)
- **Coach Plan | My Plans** pill switcher (for coached clients; solo clients see their own active plan or browse starter programs)
- **Quick Weight log**, **Streak banner**, **Activity summary card** (links to `workout/activity` / `progress/activity`)

### Tab 2: `Workout` (`/(client)/workout`)
- Weekly day pills, exercise list with thumbnail/video badges, superset labels, progressive overload hints, coach notes
- **Active Workout Logger (`workout/active`):** Per-set weight/reps/time/distance inputs, checkbox completion with haptics, auto rest timer bar, skip-with-reason, finish summary & PR detection (`POST /workouts/logs`)
- **Standalone Timers (`workout/timer`):** Rest countdown, HIIT intervals, stopwatch
- **Guided Classes (`workout/classes`)** & **Exercise Library (`workout/exercises`)** with filters & video link playback
- **My Plans / Multi-Day Builder (`plans/workouts` & `plans/workout-editor`):** Create, edit, clone starter programs, duplicate, delete, and activate personal multi-day workout plans directly on mobile & web

### Tab 3: `Diet` (`/(client)/diet`)
- SVG Calorie & Macro ring + Micronutrient summary
- Meal cards (`Breakfast`, `Lunch`, `Snacks`, `Dinner`) with **`Eaten` / `Changed` / `Skipped`** pills
- **Swap Meal / Log Food (`diet/log-food`):** IFCT + custom food search, portion multiplier, custom food creation
- **Barcode Scanner (`diet/barcode`):** `expo-camera` EAN/UPC → `GET /diets/foods/barcode/:code` (Open Food Facts fallback) + manual entry
- **Recipes (`diet/recipes`):** Browse hero photo cards, inspect steps, log serving straight into today's meal
- **My Diet Plans / Multi-Day Builder (`plans/diets` & `plans/diet-editor`):** Create, edit (daily or weekly Mon–Sun), clone starter diet programs, and activate personal diet plans on mobile & web

### Tab 4: `Chat` (`/(client)/chat`) — *Phase 3*
- Direct coach thread powered by `@ably/pubsub-device` (v3 MAU-compatible)
- Self-guided empty state when `trainerId === null`
- Text + auto-links, link previews, `expo-av` voice notes, photos/videos (Cloudinary), interactive Workout/Diet Plan cards, typing, Online presence, read ticks, soft-delete

### Tab 5: `Progress` (`/(client)/progress`)
- **Weight trend SVG line chart**, goal progress, **Personal Records (PRs)**
- Body measurements log (waist, chest, arms, hips, etc.)
- **Progress Photos:** Camera/gallery capture (`expo-image-picker`) → direct Cloudinary upload (`fitpro/progress-photos/{userId}`)
- **Weekly Check-in (`progress/check-in`):** Energy, sleep, stress, hunger, adherence sliders + notes + coach feedback display
- **Activity Log (`progress/activity`):** Daily steps, active minutes, calories burned, distance
- **Goals, Reminders & DPDP Profile (`progress/profile`):** Targets, reminder times, data export (`GET /me/export`), account deletion request (`POST /me/deletion-request`), Sign Out

---

## 4. Trainer Companion — `(trainer)` 5 Bottom Tabs + Stack Screens (*Phase 4*)

Bottom tab order: **`Dashboard` · `Clients` · `Chat` · `Leads` · `More`**

1. **`Dashboard`:** KPI strip (`Active Clients`, `7d Adherence`, `Check-ins Due`, `Unread Messages`), `Needs Attention` list, quick actions (`Invite Client`, `Open Chat`, `View Leads`)
2. **`Clients`:** Status chips + search, Invite Client (`POST /invites` + WhatsApp share + Copy link), Client Detail (`clients/[id]`) with health profile, adherence, progress photos viewer, check-in feedback reply, private notes, quick template assign, and **Message** button
3. **`Chat`:** Live inbox sorted by latest message, New Chat picker, unread pills, voice/video/media, **Share Plan Card** (with optional *"Also assign as client's active plan"*)
4. **`Leads`:** Inbound trainer-website inquiries (`GET /trainers/leads`), inline status pills (`New` → `Contacted` → `Converted` → `Archived`), WhatsApp CTA, 1-tap Send Invite
5. **`More` (`profile`):** Read-only Workout & Diet template list with quick **Assign to Client** (heavy multi-day editing opens on web), trainer subdomain URL copy, notification preferences, Sign Out

---

## 5. Backend Notifications & Release (*Phase 5*)
- Add `expoPushTokens: string[]` on `UserModel`.
- Add `check_in_submitted` and `check_in_feedback` to `NotificationType` in `@fitpro/constants` (planned for Phase 5).
- Endpoints: `POST /api/v1/notifications/register-token`, `DELETE /api/v1/notifications/unregister-token`, `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`.
- Trigger Expo Push on: new chat message, new website lead, plan assignment, check-in submission, and trainer check-in feedback.
- Local scheduled reminders synced from `ClientGoal.reminders`.
- Testing on Android physical phone uses machine LAN IP (or HTTPS tunnel) in `EXPO_PUBLIC_API_URL` and EAS Development Build (`eas.json`) for native push/deep links.

---

## 6. Phasing
- **Phase 0:** Foundation (`metro.config.js`, `assets/`, `.env.example`, design tokens, API client, Cloudinary helper, UI kit, Zustand store)
- **Phase 1:** Auth (Email+Password, Email OTP, Google OAuth, Phone OTP), invite deep links, role gate, onboarding screens
- **Phase 2:** Client core (5 tabs, Today, Workout logger + timers + classes + exercises, Diet + swap + barcode + recipes, Progress + photos + check-in + activity + goals/DPDP, **plus mobile self-guided multi-day Workout & Diet plan builders**)
- **Phase 3:** Real-time Ably v3 Chat + media + voice notes + plan cards
- **Phase 4:** Full Trainer companion screens (`Dashboard`, `Clients`, `Leads`, `Chat`, `More`)
- **Phase 5:** Backend Expo Push routes + local reminders + `eas.json`
