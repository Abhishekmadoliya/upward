# FitPro: Architecture & Project Structure Guide

*Trainer-client fitness management platform (Monorepo: Expo Mobile + Next.js Web + Express.js Node ES Modules Backend + MongoDB Atlas + Clerk)*

---

## 1. Monorepo Overview

FitPro is organized as a unified TypeScript monorepo using **pnpm workspaces** and **Turborepo**.

```
fitpro/
├── apps/
│   ├── api/                    # Node.js + Express.js REST API (ES Modules + MongoDB Atlas)
│   ├── mobile/                 # Expo React Native App (Client & Trainer mobile experience)
│   └── web/                    # Next.js 15 App Router (Trainer web dashboard)
│
├── packages/
│   ├── constants/              # Shared enums, statuses, roles, and API routes
│   ├── shared-types/           # Shared TypeScript interfaces for models & API contracts
│   ├── validation/             # Zod validation schemas shared across API, mobile, and web
│   ├── api-client/             # Type-safe API client wrapper for frontend apps
│   └── config/                 # Shared linting, tsconfig, and tooling configs
│
├── docs/                       # Product Requirements & User Flow documentation
│   ├── FitPro Product Requirements Document.md
│   ├── trainerflow.md
│   ├── userFlow.md
│   └── prd.md
│
├── .env.example                # Unified environment variables template
├── package.json                # Monorepo root package.json
├── pnpm-workspace.yaml         # pnpm workspace definition
├── turbo.json                  # Turborepo task pipeline configuration
└── tsconfig.base.json          # Root TypeScript configuration
```

---

## 2. Shared Packages (`packages/`)

To keep code DRY and prevent frontend/backend drift, core domain definitions live in `packages/`:

| Package | Purpose | Used by |
| :--- | :--- | :--- |
| `@fitpro/constants` | `UserRole` (`trainer`, `client`), `ClientStatus`, `MealStatus`, `WorkoutLogStatus`, `FoodPreference`, `MuscleGroup`, `API_ROUTES` | `api`, `mobile`, `web`, `shared-types`, `validation` |
| `@fitpro/shared-types` | Domain TypeScript interfaces (`User`, `TrainerProfile`, `ClientProfile`, `WorkoutPlan`, `WorkoutLog`, `DietPlan`, `MealLog`, `ProgressEntry`, `CheckIn`, `Conversation`, `Message`) | `api`, `mobile`, `web`, `api-client` |
| `@fitpro/validation` | Zod schemas for input validation: `selectRoleSchema`, `trainerProfileSchema`, `clientIntakeSchema`, `workoutPlanSchema`, `workoutLogSchema`, `dietPlanSchema`, `mealLogSchema`, `progressEntrySchema`, `checkInSchema` | `api` (Express validation middleware), `mobile` & `web` (form validation) |
| `@fitpro/api-client` | Typed client class (`FitProApiClient`) wrapping `fetch` with token caching and error handling | `mobile`, `web` |
| `@fitpro/config` | Shared ESLint presets and base configs | All packages and apps |

---

## 3. Backend Architecture: Express.js with Node in ES Modules (`apps/api`)

The backend is built with **Node.js, Express.js, and ES Modules (`"type": "module"`)**, structured in self-contained feature modules:

```
apps/api/src/
├── app.ts                      # Express app initialization, global middlewares, route mounting
├── index.ts                    # Server entry point, MongoDB connection & port listening
├── config/
│   ├── db.ts                   # Mongoose connection to MongoDB Atlas
│   └── env.ts                  # Environment variables parser & defaults
├── middleware/
│   ├── auth.middleware.ts      # Clerk Bearer session verification via @clerk/backend
│   ├── role.middleware.ts      # Role-based access control (requireRole(UserRole.TRAINER))
│   ├── validate.middleware.ts  # Generic Zod request body validation middleware
│   └── error.middleware.ts     # Centralized error handler
└── modules/
    ├── auth/                   # /me, /me/role endpoints
    │   ├── auth.controller.ts
    │   └── auth.routes.ts
    ├── webhooks/               # Clerk user.created/updated webhook handler (Svix)
    │   ├── webhooks.controller.ts
    │   └── webhooks.routes.ts
    ├── users/                  # User identity, role, profile service
    │   ├── user.model.ts
    │   └── user.service.ts
    ├── trainers/               # Trainer profiles, specialties, bio
    │   ├── trainer.model.ts
    │   ├── trainer.controller.ts
    │   └── trainer.routes.ts
    ├── clients/                # Client profiles, baseline health intake, status
    │   ├── client.model.ts
    │   ├── client.controller.ts
    │   └── client.routes.ts
    ├── invites/                # Invite token generation & acceptance (TTL index)
    │   ├── invite.model.ts
    │   ├── invite.controller.ts
    │   └── invite.routes.ts
    ├── workouts/               # Exercises library, plan builders/templates, workout logs
    │   ├── workout.models.ts   # Exercise, WorkoutPlan, WorkoutLog models
    │   ├── workout.controller.ts
    │   └── workout.routes.ts
    ├── diets/                  # IFCT Indian food composition, diet plans, meal logs
    │   ├── diet.models.ts      # Food, DietPlan, MealLog models
    │   ├── diet.controller.ts
    │   └── diet.routes.ts
    ├── progress/               # Weight, body measurements, photo uploads, check-in forms
    │   ├── progress.models.ts  # ProgressEntry, CheckIn models
    │   ├── progress.controller.ts
    │   └── progress.routes.ts
    ├── chat/                   # 1-on-1 conversations & messages
    │   ├── chat.models.ts      # Conversation, Message models
    │   ├── chat.controller.ts
    │   └── chat.routes.ts
    └── notifications/          # Push notification dispatch & tracking
        └── notification.model.ts
```

---

## 4. Mobile App Architecture (`apps/mobile`)

Built with **React Native** and **Expo Router** (file-based routing), serving both Trainers and Clients from one codebase:

```
apps/mobile/
├── app/
│   ├── _layout.tsx             # Root layout with ClerkProvider and auth initialization
│   ├── index.tsx               # Gateway redirector (unauthenticated -> sign-in, trainer -> /dashboard, client -> /today)
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── sign-in.tsx         # Phone number OTP input screen
│   │   ├── role-selection.tsx  # "I'm a Trainer" vs "I'm a Client" selection
│   │   └── onboarding/
│   │       ├── trainer.tsx     # Trainer bio, experience, specialization setup
│   │       └── client.tsx      # Client health profile intake (age, height, weight, food pref)
│   ├── (trainer)/              # Trainer experience
│   │   ├── _layout.tsx         # Tab navigation layout for trainers
│   │   ├── (tabs)/
│   │   │   ├── dashboard.tsx   # Daily overview, inactive client alerts (missed 2+ days)
│   │   │   ├── clients/        # Client roster, search, intake review, plan assignment
│   │   │   ├── plans/          # Workout & diet plan library and template manager
│   │   │   ├── chat/           # Client chat inbox
│   │   │   └── profile.tsx     # Trainer business profile & settings
│   └── (client)/               # Client experience (optimized for <30 sec daily logging)
│       ├── _layout.tsx         # Tab navigation layout for clients
│       ├── (tabs)/
│       │   ├── index.tsx       # Today's Home: Today's workout, meal checklist, water tracker
│       │   ├── workout/        # Active workout player: video demo, sets/reps log, rest timer
│       │   ├── diet/           # Diet view: meals, portions, macros, eaten/skipped/changed log
│       │   ├── progress/       # Progress log: weight, body measurements, photo uploads, check-in
│       │   ├── chat/           # Chat with trainer
│       │   └── profile.tsx     # Health profile & privacy controls (DPDP compliance)
└── src/
    ├── components/             # Reusable UI primitives (Buttons, Inputs, Cards, Modals)
    ├── store/                  # Zustand stores (authStore, workoutActiveStore, offlineQueueStore)
    ├── services/               # ApiClient, offline queue sync, local storage
    └── hooks/                  # Custom hooks (useWorkoutTimer, useAdherence)
```

---

## 5. Web Dashboard Architecture (`apps/web`)

Built with **Next.js 15 (App Router)** and **Tailwind CSS**, designed for trainers to build rich plans on desktop screens:

```
apps/web/
├── app/
│   ├── layout.tsx              # Root layout with ClerkProvider and theme styles
│   ├── page.tsx                # Redirect to dashboard
│   ├── middleware.ts           # Clerk route protection
│   └── (dashboard)/
│       ├── layout.tsx          # Dashboard layout with sidebar navigation & UserButton
│       ├── page.tsx            # Trainer overview (active clients, adherence %, alerts)
│       ├── clients/
│       │   ├── page.tsx        # Client roster & status filtering
│       │   └── [id]/page.tsx   # Detailed client profile, adherence graphs, assign plan
│       ├── plans/
│       │   ├── page.tsx        # Templates & plan manager
│       │   ├── workouts/       # Workout plan builder (drag-and-drop exercises, sets, reps)
│       │   └── diets/          # Diet plan builder (macro targets, Indian IFCT food lookup)
│       ├── messages/           # Desktop messaging center
│       └── settings/           # Profile & notification settings
└── src/
    ├── components/             # UI components (tables, badges, modal dialogs, metric cards)
    ├── features/               # Plan builder widgets, client intake inspectors
    └── lib/                    # API client instance, date formatters, utils
```

---

## 6. Getting Started

### 1. Install dependencies
```bash
pnpm install
```

### 2. Configure Environment Variables
Copy `.env.example` to respective environment files:
- `apps/api/.env`
- `apps/web/.env.local`
- `apps/mobile/.env`

### 3. Start Development
```bash
# Run everything simultaneously with Turborepo:
pnpm dev

# Or run specific apps:
pnpm --filter @fitpro/api dev
pnpm --filter @fitpro/mobile dev
pnpm --filter @fitpro/web dev
```
"# upward" 
