import mongoose, { Schema, Document } from 'mongoose';
import type { TrainerSiteTheme } from '@fitpro/shared-types';

export interface ISiteTemplate extends Document {
  key: string;
  name: string;
  tagline: string;
  description: string;
  category: 'editorial' | 'performance' | 'wellness' | 'creator';
  previewImageUrl?: string;
  accentColor: string;
  supportsDark: boolean;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  defaultTheme: TrainerSiteTheme;
}

const SiteTemplateSchema = new Schema<ISiteTemplate>(
  {
    key: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    tagline: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['editorial', 'performance', 'wellness', 'creator'],
      default: 'wellness',
    },
    previewImageUrl: { type: String },
    accentColor: { type: String, default: '#0D8075' },
    supportsDark: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 10 },
    defaultTheme: {
      accentColor: { type: String, default: '#0D8075' },
      secondaryColor: { type: String },
      surfaceMode: { type: String, enum: ['light', 'dark'], default: 'light' },
      buttonStyle: { type: String, enum: ['rounded', 'sharp', 'pill'], default: 'rounded' },
    },
  },
  { timestamps: true }
);

export const SiteTemplateModel = mongoose.model<ISiteTemplate>(
  'SiteTemplate',
  SiteTemplateSchema
);
