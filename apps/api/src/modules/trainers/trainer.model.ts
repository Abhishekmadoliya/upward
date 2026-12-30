import mongoose, { Schema, Document, Types } from 'mongoose';
import type { TrainerWebsiteSnapshot } from '@fitpro/shared-types';

export interface ISlugHistoryEntry {
  slug: string;
  releasedAt: Date;
  expiresAt: Date;
}

export interface ITrainerProfile extends Document {
  userId: Types.ObjectId;
  slug: string;
  brandName?: string;
  logoUrl?: string;
  templateKey?: string;
  specialization: string[];
  experienceYears: number;
  bio?: string;
  coverImageUrl?: string;
  certifications: string[];
  transformations: {
    clientName: string;
    description: string;
    beforePhotoUrl?: string;
    afterPhotoUrl?: string;
  }[];
  customDomain?: string;
  customDomainStatus?: 'none' | 'pending' | 'verified';
  isPublished: boolean;
  publishedAt?: Date | null;
  draftSite?: TrainerWebsiteSnapshot | null;
  publishedSite?: TrainerWebsiteSnapshot | null;
  slugHistory: ISlugHistoryEntry[];
}

const SlugHistorySchema = new Schema<ISlugHistoryEntry>(
  {
    slug: { type: String, required: true, lowercase: true, trim: true },
    releasedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { _id: false }
);

const TrainerProfileSchema = new Schema<ITrainerProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    slug: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    brandName: { type: String },
    logoUrl: { type: String },
    templateKey: { type: String, default: 'clinical-forest' },
    specialization: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0 },
    bio: { type: String },
    coverImageUrl: { type: String },
    certifications: { type: [String], default: [] },
    transformations: [
      {
        clientName: { type: String, required: true },
        description: { type: String, required: true },
        beforePhotoUrl: { type: String },
        afterPhotoUrl: { type: String },
      },
    ],
    customDomain: { type: String, sparse: true, unique: true, lowercase: true, trim: true },
    customDomainStatus: {
      type: String,
      enum: ['none', 'pending', 'verified'],
      default: 'none',
    },
    isPublished: { type: Boolean, default: false, index: true },
    publishedAt: { type: Date, default: null },
    draftSite: { type: Schema.Types.Mixed, default: null },
    publishedSite: { type: Schema.Types.Mixed, default: null },
    slugHistory: { type: [SlugHistorySchema], default: [] },
  },
  { timestamps: true }
);

TrainerProfileSchema.index({ isPublished: 1, slug: 1 });
TrainerProfileSchema.index({ 'slugHistory.slug': 1, 'slugHistory.expiresAt': 1 });

export const TrainerProfileModel = mongoose.model<ITrainerProfile>('TrainerProfile', TrainerProfileSchema);
