# FitPro Client Mobile App — Wireframe & High-Fidelity UI Review

> Designed with **Nano Banana (`image-generator`)** to bring the **FitPro web client portal's** signature aesthetic directly to mobile: crisp `#f2f6f9` canvas, floating white pill bottom bar with `#101828` active tab, lush emerald gradient hero card (`#4f9f58 → #63b369`), appetizing Indian food photography, clean tabular numbers, and thin-stroke Lucide icons.

---

## 1. Visual Design System (Matched to Web Client Portal)

| Token                      | Value                                               | Usage                                                                                        |
| -------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **Canvas**                 | `#f2f6f9`                                           | Soft cool off-white screen background (matches `ClientShell.tsx`)                            |
| **Card Surface**           | `#ffffff`                                           | `rounded-[24px]`–`rounded-[28px]` bento cards with subtle hairline border & soft drop shadow |
| **Hero Gradient**          | `#4f9f58 → #52a65b → #63b369`                       | Signature Today calorie & macro banner                                                       |
| **Primary Emerald**        | `#4ea854`                                           | Active buttons, progress bars, checkmarks, selected rings                                    |
| **Dark Ink / Active Pill** | `#101828`                                           | Floating bottom nav active pill, date strip active circle, workout hero card                 |
| **Macro Accents**          | Protein `#4ea854` · Fat `#f59e0b` · Carbs `#3b82f6` | Consistent across rings, bars, and builder chips                                             |
| **Hydration / Streak**     | Water `#0284c7` · Streak `#ea580c`                  | Quick-log widgets & status pills                                                             |
| **Navigation Chrome**      | Floating white pill dock (`5 tabs`)                 | `Today · Workout · Diet · Chat · Progress` (hidden on immersive stack screens)               |

---

## 2. UX Wireframe Architecture (Full Client Flow)

![FitPro Client Mobile App UX Wireframe Flow](./mobileclientscreens/00-ux-wireframe-flow.jpg)

> _Note: Minor micro-label render artifacts in the blueprint (`SRIMARY HUB`, `Build Musclo`, `Eoten`, `GGALS & DPDP`) are from image generation and will use clean real text in React Native._

---

## 3. High-Fidelity Screen-by-Screen Designs (16 Screens)

### 01 · Sign In & 02 · 3-Step Health Intake

![Sign In and Health Intake](./mobileclientscreens/01-02-sign-in-and-health-intake.jpg)

- **Sign In:** Obsidian-forest `#0b1915` brand hero overlapping a rounded `#f2f6f9` sheet — Google OAuth pill, Email (Password / OTP), Phone OTP toggle, DPDP trust footer.
- **Health Intake (`2/3`):** Emerald progress bar, 2×2 Indian diet preference cards (`Vegetarian`, `Non-Veg`, `Eggetarian`, `Vegan`), stacked lifestyle cards, pinned emerald CTA.

---

### 03A & 03B · Today Hub (Hero & Scrolled Views)

![Today Dashboard Hero and Scrolled Views](./mobileclientscreens/03-today-dashboard-hero-and-meals.jpg)

- **Top fold (`03A`):** `FitPro` dot header, `Coach Plan | My Plans` switcher, floating 5-day date strip (`SAT 26` in `#101828`), **signature emerald gradient banner** with calorie ring + `Goal`/`Eaten` white pills + 3 inner macro cards (`Protein`, `Fat`, `Carbs`), dark `#101828` **Today's Workout** hero card with `Timer` chip, floating 5-tab white pill dock.
- **Scrolled fold (`03B`):** Streak banner, **Water Intake** (`+250` / `+500`), side-by-side **Log Weight** & **Activity** bento cards, and Indian meal quick-check cards with real food thumbnails & `Eaten / Swap / Skip` pills.
- _Implementation polish:_ On the real app, we'll render the calorie ring inside a crisp solid white circle bubble (just like the web client banner) for maximum contrast.

---

### 04 · Workout Hub & 05 · Active Workout Player

![Workout Hub and Active Workout Player](./mobileclientscreens/04-05-workout-hub-and-active-player.jpg)

- **Workout Hub (`04`):** Horizontal shortcut chips (`My Plans`, `Timers`, `Classes`, `Library`), day pills, athletic dark hero card with `Start Active Workout`, exercise rows with thumbnail, progressive overload hint (`Next: 22.5 kg`), and superset badges.
- **Active Workout Player (`05`):** Full-screen immersive player (bottom dock hidden), live elapsed/set counter pill, video demo strip, `SET / KG / REPS / DONE` table with soft-emerald completed rows, sticky dark **Rest `00:45`** timer bar (`+30s` / `Skip`), and pinned emerald **Finish & Save Workout** CTA.
- _Note: Small counter text in the mockup reads `7/16`; the live player computes `completedSets/totalSets` dynamically._

---

### 06 · Meal Plan (IFCT) & 07 · Barcode Scanner Sheet

![Meal Plan and Barcode Scanner](./mobileclientscreens/06-07-diet-meal-plan-and-barcode-scanner.jpg)

- **Meal Plan (`06`):** Date strip, nutrition donut card with `g / % / cals` toggle & macro bars, quick-action chips, appetizing Indian meal cards with food thumbnails, `+ Log` chip, and `Eaten / Swap / Skip` status pills.
- **Barcode Scanner (`07`):** Live camera viewfinder with emerald corner reticle & scan line, smooth white bottom sheet showing Open Food Facts match, macro pill strip, `0.5×–2×` serving selector, meal slot chips, and `Log to Snacks` button.

---

### 08 · My Plans & 09 · Multi-Day Plan Builder

![My Plans and Multi-Day Plan Builder](./mobileclientscreens/08-09-my-plans-and-multi-day-builder.jpg)

- **My Plans (`08`):** `Workouts | Diets` pill switcher, active personal plan card with emerald border, inactive personal plan with `Activate / Edit`, and Starter Programs with 1-tap `Clone to My Plans`.
- **Multi-Day Builder (`09`):** Inline plan name header + check save button, dark `#101828` live macro total pill strip, `Daily | Weekly (Mon–Sun)` toggle, weekday pills, clean meal cards with portion chips & `+ Food`, pinned `Save Weekly Plan` button. _(Same visual grammar powers the Workout Plan Builder.)_

---

### 10 · Progress, PRs & Photos & 11 · Weekly Check-in

![Progress and Weekly Check-in](./mobileclientscreens/10-11-progress-prs-and-weekly-checkin.jpg)

- **Progress (`10`):** Shortcut chips (`Log Weight`, `Check-in`, `Activity`), smooth emerald SVG weight trend chart with delta badge, PR trophy cards, private `Coach-only` progress photo grid with `Take Photo / Gallery`.
- **Weekly Check-in (`11`):** Tactile 1–5 pill score pickers (`Energy`, `Sleep`, `Stress`, `Hunger`, `Adherence`), notes input, `Submit Check-in`, and highlighted **Coach Feedback** reply card below.

---

### 12 · Real-Time Coach Chat & 13 · Goals, Reminders & DPDP Profile

![Coach Chat and Goals Profile](./mobileclientscreens/12-13-coach-chat-and-goals-dpdp-profile.jpg)

- **Coach Chat (`12`):** White rounded coach header with emerald Online dot & `typing...`, text bubbles with read ticks, **voice note waveform bubble (`1.5×`)**, embedded interactive **Workout Plan card** (`Open Workout →`), floating camera/mic/send composer.
- **Goals & Profile (`13`):** Athlete identity card with `Connected to Coach` pill, 2×2 **Daily Targets** bento grid, **Reminders** emerald toggle switches, and **DPDP Act** privacy actions (`Export My Data`, `Request Account Deletion`).
- _Implementation note:_ In code we'll use crisp thin-stroke Lucide icons everywhere in place of the tiny colored glyph accents shown in the `Daily Targets` grid.

---

### 14 · Guided Classes, 15 · Indian Recipes & 16 · Workout Timers

![Guided Classes Recipes and Timers](./mobileclientscreens/14-15-16-classes-recipes-and-workout-timers.jpg)

- **Guided Classes (`14`):** Filter pills, rich photo video cards with `LIVE` coral badge and `Join Live` / `Watch Session`.
- **Indian Recipes (`15`):** Studio-lit Indian dish cards (`Paneer Bhurji`, `Moong Dal Chilla`) with preference/prep badges, macro summary, and `+ Log 1 Serving`.
- **Workout Timers (`16`):** `Rest | HIIT | Stopwatch` pill tabs, oversized emerald circular countdown ring (`00:45`), circular reset + wide emerald Pause pill, quick preset chips (`30s–2m`).

---

## 4. Key Upgrade Delta vs. Current `apps/mobile` Code

Once you approve these designs, here are the exact visual upgrades we will apply inside `apps/mobile` (zero API breaking changes!):

1. **Canvas & Floating Pill Dock:** Update `emeraldTheme.bg` to **`#f2f6f9`** and convert `(client)/_layout.tsx` into the **floating white `rounded-full` pill bottom dock** with the solid `#101828` active tab pill (exact match to web `ClientShell.tsx`).
2. **Signature Today Hero Banner:** Rebuild `(client)/index.tsx`'s calorie section into the **emerald gradient `#4f9f58 → #63b369` card** with white calorie ring bubble, stacked `Goal`/`Eaten` white chips, and 3 crisp white macro cards inside.
3. **Meal & Exercise Visual Thumbnails:** Render real food/exercise/recipe/class `imageUrl` thumbnails (seeded in MongoDB) inside Meal, Workout, and Recipe cards instead of text-only rows.
4. **Live Dark Macro Strip & Active Player Polish:** Add the dark `#101828` live macro summary strip inside `diet-plan-editor.tsx`, tighten `workout-active.tsx` rows with a demo thumbnail strip, and add the **Coach-only** lock badge on progress photos.
5. **Typography & Zero-Emoji Consistency:** Crisp tabular numbers (`fontVariant: ['tabular-nums']`) and pure thin-stroke Lucide icons across all 16 client screens.
6. **Follow-up Phase:** Build **Trainer Mobile UI** next using Nano Banana with the Obsidian-Forest `#0B1915` / `#0D8075` system, then wire **Phase 3 (Ably v3 Chat)**!
