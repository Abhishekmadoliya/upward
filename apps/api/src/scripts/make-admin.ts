import { UserRole } from '@fitpro/constants';
import { connectDB, disconnectDB } from '../config/db.js';
import { clerkClient } from '../config/clerk.js';
import { UserModel } from '../modules/users/user.model.js';

async function main() {
  const identifier = process.argv[2]?.trim();
  if (!identifier) {
    console.error(
      'Usage: pnpm --filter @fitpro/api exec tsx src/scripts/make-admin.ts <email-or-clerkUserId>'
    );
    process.exit(1);
  }

  await connectDB();

  const user = await UserModel.findOne({
    $or: [{ email: identifier.toLowerCase() }, { clerkUserId: identifier }, { phone: identifier }],
  });

  if (!user) {
    console.error(`User not found for "${identifier}". Sign in once in the app first.`);
    await disconnectDB();
    process.exit(1);
  }

  user.role = UserRole.ADMIN;
  await user.save();

  if (user.clerkUserId && !user.clerkUserId.startsWith('managed_')) {
    try {
      await clerkClient.users.updateUserMetadata(user.clerkUserId, {
        publicMetadata: { role: UserRole.ADMIN },
      });
      console.log(`Synced Clerk publicMetadata.role = "admin" for ${user.clerkUserId}`);
    } catch (err: any) {
      console.warn('Warning: could not sync Clerk metadata:', err?.message || err);
    }
  }

  console.log(
    `Success: ${user.name} (${user.email || user.phone || user.clerkUserId}) is now ADMIN.`
  );
  await disconnectDB();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
