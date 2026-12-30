import crypto from 'node:crypto';
import { env } from '../../config/env.js';

export interface CloudinarySignaturePayload {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
  uploadUrl: string;
  maxFileSizeBytes: number;
  maxDurationSeconds: number;
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
  );
}

/**
 * Generates a short-lived signed upload payload so the browser can POST video
 * files directly to Cloudinary without routing media bytes through the API.
 */
export function createCloudinaryVideoSignature(
  trainerFolderSuffix?: string
): CloudinarySignaturePayload {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = trainerFolderSuffix
    ? `${env.cloudinaryUploadFolder}/${trainerFolderSuffix}`
    : env.cloudinaryUploadFolder;

  // Cloudinary expects parameters sorted alphabetically, joined with '&', + api_secret
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha1')
    .update(`${paramsToSign}${env.cloudinaryApiSecret}`)
    .digest('hex');

  return {
    signature,
    timestamp,
    cloudName: env.cloudinaryCloudName,
    apiKey: env.cloudinaryApiKey,
    folder,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/video/upload`,
    maxFileSizeBytes: 100 * 1024 * 1024, // 100 MB
    maxDurationSeconds: 60,
  };
}

export interface CloudinaryImageSignaturePayload {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
  uploadUrl: string;
  maxFileSizeBytes: number;
}

export function createCloudinaryImageSignature(
  userFolderSuffix: string
): CloudinaryImageSignaturePayload {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `fitpro/progress-photos/${userFolderSuffix}`;
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha1')
    .update(`${paramsToSign}${env.cloudinaryApiSecret}`)
    .digest('hex');

  return {
    signature,
    timestamp,
    cloudName: env.cloudinaryCloudName,
    apiKey: env.cloudinaryApiKey,
    folder,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/image/upload`,
    maxFileSizeBytes: 10 * 1024 * 1024, // 10 MB
  };
}

export interface AdminMediaSignaturePayload {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
  uploadUrl: string;
  resourceType: 'image' | 'video';
  maxFileSizeBytes: number;
}

export function createAdminMediaSignature(
  resourceType: 'image' | 'video',
  category: 'food' | 'diet' | 'exercise' | 'recipe' | 'class' | 'workout' | 'general'
): AdminMediaSignaturePayload {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `fitpro/admin/${category}`;
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha1')
    .update(`${paramsToSign}${env.cloudinaryApiSecret}`)
    .digest('hex');

  return {
    signature,
    timestamp,
    cloudName: env.cloudinaryCloudName,
    apiKey: env.cloudinaryApiKey,
    folder,
    resourceType,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/${resourceType}/upload`,
    maxFileSizeBytes: resourceType === 'video' ? 100 * 1024 * 1024 : 10 * 1024 * 1024,
  };
}

export function createTrainerSiteImageSignature(
  userFolderSuffix: string,
  purpose: 'logo' | 'cover' | 'transformation' | 'og'
): CloudinaryImageSignaturePayload {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `fitpro/trainer-sites/${userFolderSuffix}/${purpose}`;
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha1')
    .update(`${paramsToSign}${env.cloudinaryApiSecret}`)
    .digest('hex');

  return {
    signature,
    timestamp,
    cloudName: env.cloudinaryCloudName,
    apiKey: env.cloudinaryApiKey,
    folder,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/image/upload`,
    maxFileSizeBytes: 5 * 1024 * 1024, // 5 MB
  };
}

export interface ChatMediaSignaturePayload {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
  uploadUrl: string;
  resourceType: 'image' | 'video';
  maxFileSizeBytes: number;
}

/**
 * Signed direct upload for chat media scoped strictly to a conversation folder.
 * Note: Cloudinary handles audio/voice notes under resource_type = "video".
 */
export function createChatMediaSignature(
  conversationId: string,
  kind: 'image' | 'video' | 'voice'
): ChatMediaSignaturePayload {
  const timestamp = Math.floor(Date.now() / 1000);
  const resourceType: 'image' | 'video' = kind === 'image' ? 'image' : 'video';
  const folder = `fitpro/chat/${conversationId}/${kind}`;
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha1')
    .update(`${paramsToSign}${env.cloudinaryApiSecret}`)
    .digest('hex');

  const maxFileSizeBytes =
    kind === 'image'
      ? 10 * 1024 * 1024
      : kind === 'voice'
        ? 25 * 1024 * 1024
        : 100 * 1024 * 1024;

  return {
    signature,
    timestamp,
    cloudName: env.cloudinaryCloudName,
    apiKey: env.cloudinaryApiKey,
    folder,
    resourceType,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/${resourceType}/upload`,
    maxFileSizeBytes,
  };
}
