# FitPro: Product Requirements Document

_Trainer-client fitness management platform (Mobile + Web + API). Stack: React Native, Next.js, expressjs, MongoDB, Clerk. Version 1.0, November 2026._

## 1. Overview

FitPro is a platform where fitness trainers manage their clients' workout plans, diet plans, health information and progress in one place. Clients follow their plans daily from a mobile app and log their activity. Trainers monitor adherence, adjust plans and communicate with clients.

**Problem.** Trainers in India mostly manage clients through WhatsApp, Excel sheets and PDFs. Plans get lost, progress is tracked inconsistently, and trainers cannot easily see who is following the plan and who has dropped off.

**Solution.** A single system where the trainer builds plans once (with reusable templates), clients log in under 30 seconds a day, and the trainer sees adherence and progress at a glance.

## 2. Goals and Non-Goals

**Goals (MVP)**

- Let a trainer onboard and manage clients with health profiles.
- Let a trainer create and assign workout plans and diet plans, with templates.
- Let clients view today's workout and meals, and log completion.
- Let clients log weight, measurements and photos, and let trainers view trends.
- Provide notifications and basic chat between trainer and client.

**Non-goals (MVP)**

- Payments and subscriptions (phase 2).
- Video calls and session scheduling (phase 2).
- Wearable integrations (phase 2).
- Trainer marketplace or client-side trainer discovery (phase 3).
- AI-generated plans (phase 3).

## 3. Target Users

| Persona     | Description                                                                         | Key need                                                                |
| ----------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Trainer** | Independent personal trainer, nutritionist or small gym coach with 5 to 100 clients | Save time building plans, see who is slipping, keep clients accountable |
| **Client**  | Person working with a trainer for weight loss, muscle gain or general fitness       | Clear daily instructions, easy logging, feedback from the trainer       |

## 4. User Roles and Access Rules

- Each account has exactly one role: **trainer** or **client** (MVP).
- A trainer can only access data of clients linked to them.
- A client can only access their own data and their trainer's shared plans.
- Progress photos are visible only to the client and their trainer.
- Role is stored in Clerk (`publicMetadata.role`) and mirrored in MongoDB. Authorization is always enforced in the API, never only in the UI.

## 5. Core User Flows

### 5.1 Authentication and onboarding

1. User opens the app and enters their phone number.
2. Clerk sends an OTP and verifies it. Login and registration are the same screen.
3. If the user is **new** and arrived through an invite link, they become a client linked to that trainer automatically. No role question is shown.
4. If the user is **new** and signed up directly, they choose **I'm a Trainer** or **I'm a Client**.
5. If the user is **returning**, they go straight to the home screen.
6. Trainers complete a profile (name, photo, specialization, experience). Clients complete a health profile (age, height, weight, goal, conditions, food preference, allergies).

### 5.2 Trainer flow

Dashboard, then add client (invite link, QR or phone number), then intake and baseline assessment, then create workout and diet plan (or apply a template), then monitor adherence and progress, then chat and adjust plans.

### 5.3 Client flow

Home screen showing today's workout and meals, then do workout (view demo, log sets and reps), then mark meals eaten, skipped or changed, then log weight and photos, then weekly check-in, then receive trainer feedback.

## 6. Functional Requirements

Priority: **P0** = must have for MVP, **P1** = should have, **P2** = later.

### 6.1 Authentication (P0)

- Phone OTP sign-in through Clerk (see Section 9 on SMS availability in India).
- Role selection for new direct sign-ups; role is locked after selection.
- Invite link that attaches a new client to the inviting trainer.
- Terms and privacy consent captured at first sign-in, with timestamp stored.

### 6.2 Client management (P0)

- Trainer can create, view, edit and archive clients.
- Client health profile with goals, conditions and injuries.
- Client list with search and filters (active, inactive, needs attention).
- Invite generation and tracking (pending, accepted, expired).

### 6.3 Workout plans (P0)

- Exercise library with name, muscle group, equipment and demo video link. Seeded with a default set; trainers can add custom exercises.
- Plan builder: plan has days, days have exercises, exercises have sets, reps, rest and notes.
- Reusable templates that can be copied and assigned to any client.
- Client logs actual weight and reps per set, marks workout complete, can skip with a reason and add a note.

### 6.4 Diet plans (P0)

- Food database seeded from Indian food composition data (IFCT) with calories and macros per serving.
- Plan builder: plan has meals (breakfast, lunch, snacks, dinner), meals have food items with portions.
- Calories and macros auto-calculated per meal and per day.
- Client marks each meal eaten, skipped or changed, and logs water intake.
- Templates, veg and non-veg tagging.

### 6.5 Progress tracking (P0)

- Weight log, body measurements and progress photos.
- Charts of trends against the goal.
- Weekly check-in form (energy, sleep, stress, hunger, adherence).

### 6.6 Notifications and chat (P0 basic, P1 rich)

- Push notifications: workout reminder, meal reminder, weigh-in reminder, plan updated, new message.
- P0: text chat between trainer and client.
- P1: photos and voice notes in chat.
- Trainer alerts when a client misses 2 or more days.

### 6.7 Trainer dashboard (P0 mobile, P1 web)

- Today overview, clients needing attention, recent activity.
- Web dashboard for plan building on a larger screen (P1).

### 6.8 Trainer Brand Website & Lead Generation (P0 basic on subdomain, P1 custom domain)

- Auto-generated public bio landing page on `[brand].fitpro.com`.
- Public profile showcasing: Trainer Name, Bio, Specializations, Experience, Credentials, and Transformation Gallery.
- Public Lead Capture Form (Name, WhatsApp Phone Number, Primary Fitness Goal, Note).
- Instant lead notification to Trainer Dashboard under "New Leads" tab.
- 1-Click "Send Invite" action to convert a lead directly into an active client.
- WhatsApp instant chat redirect CTA button.
- P1 capability: Custom domain mapping (`coachrahul.com` via CNAME + auto SSL) and Meta tracking pixel.

### 6.9 Phase 2 and later (P2)

Payments via Razorpay, session scheduling, video calls, PDF progress reports, wearable sync, trainer verification with certification upload, WhatsApp notifications, AI plan suggestions.

## 7. Non-Functional Requirements

- **Performance:** key screens load in under 2 seconds on a mid-range Android phone on 4G. Daily logging takes under 30 seconds.
- **Offline tolerance:** today's workout and meals are cached on the device, and logs are queued and synced when connectivity returns.
- **Security:** all traffic over HTTPS, signed URLs for photos, per-request authorization checks, rate limiting on the API.
- **Privacy and compliance:** health data is sensitive. Follow India's DPDP Act: explicit consent, purpose limitation, data export and deletion on request, and a published privacy policy.
- **Reliability:** daily database backups, error monitoring, 99.5% uptime target for MVP.
- **Accessibility:** readable font sizes and sufficient contrast. Consider English plus Hindi in a later phase.

## 8. Technical Architecture

| Layer              | Choice                                  | Notes                       |
| ------------------ | --------------------------------------- | --------------------------- |
| Mobile app         | React Native with Expo (Expo Router)    | One app, both roles         |
| Web dashboard      | Next.js (App Router) and Tailwind CSS   | Trainer-focused             |
| Backend            | node +express (TypeScript) REST API     | Feature modules             |
| Database           | MongoDB (Atlas) with Mongoose           | Document model              |
| Authentication     | Clerk                                   | Phone OTP, sessions, JWTs   |
| File storage       | Cloudflare R2 or AWS S3                 | Photos, with signed URLs    |
| Push notifications | Expo Notifications and FCM              | Reminders and alerts        |
| Hosting            | API on Railway or Render, web on Vercel | Move to AWS later if needed |

```
[Expo Mobile App]   [Next.js Web]
        \                /
         Clerk SDK (sign-in, session token)
                |
        Bearer token on every request
                |
          [expressjs API]  --verify token-->  Clerk
                |
           [MongoDB Atlas]     [R2 / S3 for photos]
```

## 9. Authentication with Clerk

**How it works**

- Mobile uses `@clerk/clerk-expo`, web uses `@clerk/nextjs`. Both handle sign-in UI state, OTP verification and token storage.
- Every API request carries the Clerk session token as a Bearer token.
- expressjs has an `AuthGuard` that verifies the token using `@clerk/backend` and attaches `clerkUserId` and `role` to the request.
- A `RolesGuard` and a decorator such as `@Roles('trainer')` protect trainer-only routes.

**Keeping Clerk and MongoDB in sync**

- Clerk owns identity (phone number, sessions). MongoDB owns the app profile and all business data.
- A Clerk **webhook** (`user.created`, `user.updated`, `user.deleted`) hits `POST /webhooks/clerk` in the API, which creates, updates or deletes the matching `users` document keyed by `clerkUserId`.
- Verify webhook signatures (Svix) before processing.
- On role selection, the API sets `publicMetadata.role` in Clerk through the Backend API and updates the MongoDB user.

**Invite links**

- Invite carries a short-lived token. When a new user signs up through it, the app calls `POST /invites/accept`, which links the client to the trainer and assigns the client role. The role question is skipped.

**Risks to verify before committing**

- Confirm that Clerk's phone OTP (SMS) works reliably for Indian numbers, including DLT registration requirements and pricing at your expected volume. If it does not fit, keep Clerk but add email OTP or Google sign-in as the fallback, or evaluate a phone-first alternative.
- Clerk is billed per monthly active user, so check cost as your client count grows.

## 10. Data Model (MongoDB)

MongoDB is document-based, so the guiding rule is: **embed data that is read together and bounded in size, reference data that is shared or grows without limit.**

| Collection        | Key fields                                                                                                            | Embed or reference                                 |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `users`           | `clerkUserId` (unique), role, name, phone, avatarUrl, consentAt                                                       | Root identity record                               |
| `trainerProfiles` | userId, slug (unique), brandName, specialization, experience, bio, certifications, customDomain | References user |
| `leads`           | trainerId, name, phone, goal, note, status (new, contacted, converted, archived)               | Inquiries from trainer's public site |
| `clientProfiles`  | userId, trainerId, goal, height, conditions, foodPreference, allergies, status                 | References user and trainer |
| `exercises`       | name, muscleGroup, equipment, videoUrl, createdBy (null for system)                                                   | Shared library, referenced by plans                |
| `workoutPlans`    | trainerId, clientId (null if template), name, isTemplate, days\[ \] with exercises\[ \] (sets, reps, rest)            | Days and exercises **embedded**                    |
| `workoutLogs`     | clientId, planId, date, exercises\[ \] with sets actually done, status, note                                          | One document per workout session                   |
| `foods`           | name, servingSize, calories, protein, carbs, fat, tags                                                                | Shared database                                    |
| `dietPlans`       | trainerId, clientId (null if template), name, isTemplate, meals\[ \] with items\[ \] (foodId, portion, cached macros) | Meals and items **embedded**                       |
| `mealLogs`        | clientId, date, mealId, status (eaten, skipped, changed), substitution, waterMl                                       | One document per day or meal                       |
| `progressEntries` | clientId, date, weight, measurements, photoKeys\[ \]                                                                  | One per check-in, **referenced** by clientId       |
| `checkIns`        | clientId, weekOf, energy, sleep, stress, hunger, notes                                                                | Weekly form                                        |
| `messages`        | conversationId, senderId, text, attachments, readAt                                                                   | Separate collection because it grows without limit |
| `invites`         | trainerId, token, phone, status, expiresAt                                                                            | TTL index on expiresAt                             |
| `notifications`   | userId, type, payload, readAt                                                                                         | Per user                                           |

**Indexes to create from day one**

- `users.clerkUserId` (unique).
- `clientProfiles.trainerId`, since every trainer query filters by it.
- `workoutLogs` and `mealLogs` on `(clientId, date)` descending.
- `progressEntries` on `(clientId, date)` descending.
- `messages` on `(conversationId, createdAt)`.
- `invites.expiresAt` as a TTL index.

**Design notes**

- Embedding days and exercises inside a plan means one read loads the whole plan, which suits the "today's workout" screen.
- Logs are separate documents from plans, so editing a plan never rewrites history.
- Cache macro values on diet plan items so totals stay stable if the food database changes.
- Every trainer-scoped query must include `trainerId` from the verified token, never from the request body.
- MongoDB has no foreign key enforcement, so enforce relationships in the service layer and use transactions (Atlas replica set) when a write spans collections.

## 11. Project Structure (Monorepo)

Use one repository with pnpm workspaces and Turborepo. TypeScript is used everywhere, so types and validation are shared.

```
fitpro/
├── apps/
│   ├── mobile/                 # Expo app (trainer + client)
│   │   ├── app/
│   │   │   ├── (auth)/         # sign-in, otp, role-select
│   │   │   ├── (trainer)/      # dashboard, clients, plans, chat
│   │   │   └── (client)/       # home, workout, diet, progress, chat
│   │   └── src/
│   │       ├── components/
│   │       ├── features/       # workout, diet, progress (per feature)
│   │       ├── hooks/
│   │       ├── store/          # Zustand
│   │       └── services/       # API calls, offline queue
│   │
│   ├── web/                    # Next.js trainer dashboard
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   ├── dashboard/
│   │   │   ├── clients/
│   │   │   └── plans/
│   │   ├── middleware.ts       # Clerk route protection
│   │   └── src/{components,features,lib}
│   │
│   └── api/                    # expressjs backend
│       └── src/
│           ├── modules/
│           │   ├── auth/           # Clerk guard, roles guard
│           │   ├── webhooks/       # Clerk webhook handler
│           │   ├── users/
│           │   ├── trainers/
│           │   ├── clients/
│           │   ├── invites/
│           │   ├── workouts/       # exercises, plans, logs
│           │   ├── diets/          # foods, plans, logs
│           │   ├── progress/       # entries, check-ins, photos
│           │   ├── chat/
│           │   └── notifications/
│           ├── common/             # guards, filters, interceptors, decorators
│           ├── database/           # Mongoose connection, seeds, indexes
│           └── main.ts
│
├── packages/
│   ├── shared-types/           # TypeScript interfaces for all entities
│   ├── validation/             # Zod schemas shared by api, web, mobile
│   ├── constants/              # roles, status enums
│   ├── api-client/             # Typed API functions
│   └── config/                 # Shared ESLint, TS, Prettier
│
├── docs/                       # API docs, data model, decisions
├── .github/workflows/          # CI/CD
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

**Conventions**

- Organize by feature, not by file type.
- Each expressjs module contains its controller, service, schema (Mongoose) and DTOs.
- Request and response shapes are defined once in `packages/validation` using Zod and reused on both sides.
- Business rules and access checks live in the API only.
- Each app has its own `.env`. Clerk publishable keys go in mobile and web, the Clerk secret key and webhook secret go only in the API. Maintain dev, staging and production environments with separate Clerk instances and separate MongoDB databases.

**MongoDB tooling note.** Mongoose is the practical ODM with expressjs (`@expressjs/mongoose`). Shared TypeScript types in `packages/shared-types` are maintained by hand or derived from the Zod schemas, since Mongo has no schema-generated types like SQL tools.

## 12. API Overview (MVP)

| Area         | Example endpoints                                                         | Access                          |
| ------------ | ------------------------------------------------------------------------- | ------------------------------- |
| Session      | `GET /me`, `POST /me/role`                                                | Any signed-in user              |
| Clients      | `GET /clients`, `POST /clients`, `GET /clients/:id`                       | Trainer                         |
| Invites      | `POST /invites`, `POST /invites/accept`                                   | Trainer, new client             |
| Workouts     | `GET /exercises`, `POST /workout-plans`, `POST /workout-plans/:id/assign` | Trainer                         |
| Workout logs | `GET /me/workout/today`, `POST /me/workout-logs`                          | Client                          |
| Diets        | `POST /diet-plans`, `GET /me/diet/today`, `POST /me/meal-logs`            | Trainer and client              |
| Progress     | `POST /me/progress`, `GET /clients/:id/progress`                          | Client writes, trainer reads    |
| Chat         | `GET /conversations`, `POST /messages`                                    | Trainer and client              |
| Webhooks     | `POST /webhooks/clerk`                                                    | Clerk only (signature verified) |

## 13. Success Metrics

- **Activation:** percentage of invited clients who finish onboarding within 48 hours (target 60% or higher).
- **Engagement:** weekly active clients as a share of all clients (target 50% or higher).
- **Logging habit:** average daily logs per active client, and median time to log.
- **Trainer value:** average number of clients per trainer and plans created per trainer.
- **Retention:** trainers still active at day 30 and day 90.

## 14. Milestones

| Phase          | Scope                                                              | Rough duration |
| -------------- | ------------------------------------------------------------------ | -------------- |
| 0. Foundations | Monorepo, Clerk setup, MongoDB Atlas, CI, auth guard, webhook sync | 1 to 2 weeks   |
| 1. Clients     | Role selection, trainer profile, client health profile, invites    | 2 weeks        |
| 2. Plans       | Exercise and food libraries, workout and diet builders, templates  | 3 to 4 weeks   |
| 3. Daily use   | Client home, workout and meal logging, progress logging            | 3 weeks        |
| 4. Engagement  | Notifications, chat, trainer alerts, offline caching               | 2 to 3 weeks   |
| 5. Beta        | Testing with 5 to 10 real trainers, fixes, store submission        | 2 to 3 weeks   |

These are estimates for a small team and will shift with team size and experience.

## 15. Risks and Open Questions

| Risk or question                                           | Mitigation                                                                                         |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Clerk SMS delivery and cost in India                       | Test early; keep an email or Google fallback                                                       |
| Relational-style data in MongoDB (trainer, clients, plans) | Follow the embed-versus-reference rules, enforce rules in the service layer, add the right indexes |
| Users choose the wrong role                                | Invite links skip the question; lock role after selection with support-assisted change             |
| Fake trainers                                              | Certification upload and approval in phase 2                                                       |
| Sensitive health data breach                               | Access checks on every query, signed photo URLs, encryption at rest (Atlas), audit logging         |
| Food database accuracy                                     | Seed from IFCT, allow trainer-custom foods, flag unverified entries                                |
| Poor connectivity in gyms                                  | Local cache and a queued sync for logs                                                             |

**Open questions**

- Is the product trainer-pays, client-pays or both?
- Should one trainer be able to have co-trainers or assistants?
- Which languages are required at launch?
- Is a separate web dashboard required in MVP, or can plan building start on mobile?
