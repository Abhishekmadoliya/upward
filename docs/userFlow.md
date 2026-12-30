Here's the client (user) flow, the other side of the app.

## 1. Onboarding (one time)

1. **Open the invite link** from the trainer (WhatsApp link, QR code, or phone number invite).
2. **Sign up** with phone OTP. If invited, the client is automatically connected to their trainer.
3. **Fill the health profile**: age, height, weight, goal, medical conditions or injuries, food preference (veg/non-veg), allergies, lifestyle.
4. **Upload starting photos and measurements** (optional but useful).
5. **Land on the home screen.**

If the client signs up without an invite, let them either **enter a trainer code** or browse trainers later (phase 2).

## 2. Home screen

Shows what the client needs to do today:

- **Today's workout** (with a Start button)
- **Today's meals** (breakfast, lunch, snacks, dinner)
- Water intake tracker
- Streak or progress summary (motivation)
- Upcoming session with the trainer
- Unread messages from the trainer

## 3. Doing the workout

1. Open today's workout and see the exercise list.
2. For each exercise: watch the **demo video**, see sets, reps, and rest time.
3. **Log actual performance** (weight lifted, reps done), tick off sets.
4. Use the rest timer between sets.
5. **Finish the workout**, rate how it felt, and add a note (e.g. "knee pain").
6. Trainer sees it instantly.

Also allow a **"skip / can't do today"** option with a reason, so trainers get honest data.

## 4. Following the diet plan

1. View meals with portions and calories or macros.
2. **Mark each meal** as eaten, skipped, or changed.
3. If changed, log what they ate instead (search the food database or add a photo).
4. Track water intake.
5. See the daily calorie and macro summary.

## 5. Tracking progress

- Log **weight** (daily or weekly).
- Add **body measurements** (waist, chest, hips, etc.) every 2 to 4 weeks.
- Upload **progress photos** (private, visible only to the trainer).
- View **charts** showing the trend against their goal.
- Weekly **check-in form**: energy, sleep, stress, hunger, adherence.

## 6. Communication

- **Chat** with the trainer (text, photos, voice notes).
- Receive **reminders**: workout time, meal time, water, weigh-in day.
- Receive plan updates and feedback notifications.

## 7. Sessions and payments

- See upcoming sessions and get reminders.
- Request to reschedule.
- Pay fees or renew a subscription via UPI (Razorpay).
- View payment history.

## 8. Profile and settings

- Edit health details and goals.
- Notification preferences.
- Privacy controls and data export or delete (needed for DPDP compliance).

## Simple summary of the flow

**Invite → Sign up → Health profile → Home → Workout and meals daily → Log progress → Weekly check-in → Trainer adjusts plan → Repeat**

## How the two sides connect

| Trainer action            | Client sees                              |
| ------------------------- | ---------------------------------------- |
| Creates workout/diet plan | Appears on home screen as today's tasks  |
| Sends message             | Push notification                        |
| Edits plan                | Updated plan with a "plan updated" alert |

| Client action           | Trainer sees                         |
| ----------------------- | ------------------------------------ |
| Completes workout       | Completion status and logged numbers |
| Logs meal or skips      | Adherence percentage                 |
| Uploads weight or photo | Progress chart updates               |
| Misses 2+ days          | Alert on the dashboard               |

## For your MVP, the client app only needs

1. Phone login and invite link
2. Health profile
3. Today's workout view and logging
4. Today's diet view and meal check-off
5. Weight and photo progress logging
6. Notifications and basic chat

The key design principle: **make daily logging take under 30 seconds.** If it's tedious, clients stop using it, and then the trainer stops finding value in the app.

I can design the **screen list (wireframe structure)** for both trainer and client apps, or the **database tables** that support these flows. Which would be more useful next?
