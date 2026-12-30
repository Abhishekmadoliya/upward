import { UserModel, IUser } from './user.model.js';
import { UserRole } from '@fitpro/constants';
import { clerkClient } from '../../config/clerk.js';

export class UserService {
  static async findByClerkId(clerkUserId: string): Promise<IUser | null> {
    return UserModel.findOne({ clerkUserId });
  }

  static async createUser(data: Partial<IUser>): Promise<IUser> {
    return UserModel.create(data);
  }

  static async upsertByClerkId(clerkUserId: string, data: Partial<IUser>): Promise<IUser> {
    return UserModel.findOneAndUpdate(
      { clerkUserId },
      { $set: data, $setOnInsert: { clerkUserId, consentAt: new Date() } },
      { new: true, upsert: true }
    );
  }

  static async findOrCreateFromClerk(clerkUserId: string): Promise<IUser> {
    const existing = await UserModel.findOne({ clerkUserId });
    if (existing) return existing;

    const clerkUser = await clerkClient.users.getUser(clerkUserId);
    const phone = clerkUser.phoneNumbers?.[0]?.phoneNumber || '';
    const email = clerkUser.emailAddresses?.[0]?.emailAddress;
    const name = `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || 'User';
    const roleFromMeta = clerkUser.publicMetadata?.role;
    const role = Object.values(UserRole).includes(roleFromMeta as UserRole)
      ? (roleFromMeta as UserRole)
      : null;

    return UserModel.findOneAndUpdate(
      { clerkUserId },
      {
        $setOnInsert: {
          clerkUserId,
          name,
          phone,
          ...(email ? { email } : {}),
          avatarUrl: clerkUser.imageUrl,
          role,
          consentAt: new Date(),
        },
      },
      { new: true, upsert: true }
    );
  }

  static async updateRole(clerkUserId: string, role: UserRole): Promise<IUser | null> {
    return UserModel.findOneAndUpdate({ clerkUserId }, { role }, { new: true });
  }

  static async deleteByClerkId(clerkUserId: string): Promise<void> {
    await UserModel.deleteOne({ clerkUserId });
  }
}
