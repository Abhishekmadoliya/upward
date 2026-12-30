import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { UserService } from '../users/user.service.js';
import { ClientProfileModel } from '../clients/client.model.js';
import { WorkoutLogModel } from '../workouts/workout.models.js';
import { MealLogModel } from '../diets/diet.models.js';
import { CheckInModel } from '../progress/progress.models.js';
import { ConversationModel, MessageModel } from '../chat/chat.models.js';
import { ClientStatus, MealStatus, WorkoutLogStatus } from '@fitpro/constants';

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export async function getTrainerDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);

    const clientProfiles = await ClientProfileModel.find({
      trainerId: trainerUser._id,
      status: { $ne: ClientStatus.ARCHIVED },
    })
      .populate('userId', 'name phone avatarUrl')
      .lean();

    const activeClients = clientProfiles.length;
    const clientUserIds = clientProfiles.map((c: any) => c.userId?._id || c.userId).filter(Boolean);

    // Build last 7 dates (oldest -> today)
    const now = new Date();
    const last7Dates: { date: string; day: string }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      last7Dates.push({ date: formatDate(d), day: DAY_NAMES[d.getUTCDay()] });
    }

    const startDate = last7Dates[0].date;
    const twoDaysAgo = last7Dates[5].date; // yesterday + today window
    const weekOfStart = last7Dates[0].date;

    const [workoutLogs, mealLogs, recentCheckIns, conversations] = await Promise.all([
      clientUserIds.length
        ? WorkoutLogModel.find({
            clientId: { $in: clientUserIds },
            date: { $gte: startDate },
          }).lean()
        : [],
      clientUserIds.length
        ? MealLogModel.find({
            clientId: { $in: clientUserIds },
            date: { $gte: startDate },
          }).lean()
        : [],
      clientUserIds.length
        ? CheckInModel.find({
            clientId: { $in: clientUserIds },
            weekOf: { $gte: weekOfStart },
          }).lean()
        : [],
      ConversationModel.find({ trainerId: trainerUser._id }).select('_id').lean(),
    ]);

    const conversationIds = conversations.map((c) => c._id);
    const unreadMessages = conversationIds.length
      ? await MessageModel.countDocuments({
          conversationId: { $in: conversationIds },
          senderId: { $ne: trainerUser._id },
          readAt: null,
        })
      : 0;

    // Daily adherence calculation (share of active clients logging a completed workout or eaten/changed meal)
    const weeklyAdherence = last7Dates.map(({ date, day }) => {
      if (activeClients === 0) return { day, date, adherence: 0 };
      const activeSet = new Set<string>();
      for (const w of workoutLogs) {
        if (w.date === date && w.status === WorkoutLogStatus.COMPLETED) {
          activeSet.add(String(w.clientId));
        }
      }
      for (const m of mealLogs) {
        if (m.date === date && (m.status === MealStatus.EATEN || m.status === MealStatus.CHANGED)) {
          activeSet.add(String(m.clientId));
        }
      }
      return {
        day,
        date,
        adherence: Math.round((activeSet.size / activeClients) * 100),
      };
    });

    const adherence7d =
      activeClients === 0
        ? 0
        : Math.round(
            weeklyAdherence.reduce((sum, d) => sum + d.adherence, 0) / weeklyAdherence.length
          );

    const checkedInSet = new Set(recentCheckIns.map((c) => String(c.clientId)));
    const checkInsDue = clientUserIds.filter((id) => !checkedInSet.has(String(id))).length;

    // Clients who have not logged anything in the last 2 days
    const recentActiveSet = new Set<string>();
    for (const w of workoutLogs) {
      if (w.date >= twoDaysAgo) recentActiveSet.add(String(w.clientId));
    }
    for (const m of mealLogs) {
      if (m.date >= twoDaysAgo) recentActiveSet.add(String(m.clientId));
    }

    const needsAttention = clientProfiles
      .filter((c: any) => {
        const uid = String(c.userId?._id || c.userId);
        return !recentActiveSet.has(uid) || c.status === ClientStatus.NEEDS_ATTENTION;
      })
      .slice(0, 6)
      .map((c: any) => ({
        clientId: String(c._id),
        userId: String(c.userId?._id || c.userId),
        name: c.userId?.name || 'Client',
        reason: !recentActiveSet.has(String(c.userId?._id || c.userId))
          ? 'No workout or meal logs in 2+ days'
          : 'Flagged for attention',
        chip: 'Missed',
      }));

    res.json({
      success: true,
      data: {
        stats: {
          activeClients,
          adherence7d,
          checkInsDue,
          unreadMessages,
        },
        needsAttention,
        weeklyAdherence,
      },
    });
  } catch (err) {
    next(err);
  }
}
