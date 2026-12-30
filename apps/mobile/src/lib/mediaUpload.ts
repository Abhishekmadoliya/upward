import { Platform } from 'react-native';
import { File, UploadType } from 'expo-file-system';

export interface CloudinarySignaturePayload {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
  uploadUrl: string;
  resourceType?: 'image' | 'video';
  maxFileSizeBytes?: number;
}

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  durationSec?: number;
  bytes?: number;
  thumbnailUrl?: string;
}

/**
 * Uploads a local file URI directly to Cloudinary using a backend-issued signature.
 * Uses Expo SDK 58's native `File.upload()` (`UploadType.MULTIPART`) on iOS/Android
 * because WinterCG `fetch` rejects legacy `{ uri, type, name }` FormData parts.
 */
export async function uploadToCloudinary(params: {
  localUri: string;
  mimeType: string;
  fileName: string;
  signature: CloudinarySignaturePayload;
}): Promise<CloudinaryUploadResult> {
  const { localUri, mimeType, fileName, signature } = params;

  if (!localUri) {
    throw new Error('Missing local file URI to upload.');
  }
  if (!signature?.uploadUrl || !signature?.apiKey || !signature?.signature || !signature?.folder) {
    throw new Error('Upload signature from Upward API is incomplete.');
  }

  // Android native modules can return bare paths like /data/user/0/... without file://
  const normalizedUri =
    localUri.startsWith('file://') ||
    localUri.startsWith('content://') ||
    localUri.startsWith('blob:') ||
    localUri.startsWith('http://') ||
    localUri.startsWith('https://')
      ? localUri
      : `file://${localUri}`;

  const normalizedMime =
    mimeType === 'image/jpg' ? 'image/jpeg' : mimeType || 'application/octet-stream';

  const parameters: Record<string, string> = {
    api_key: signature.apiKey,
    timestamp: String(signature.timestamp),
    signature: signature.signature,
    folder: signature.folder,
  };

  let status = 0;
  let rawBody = '';

  try {
    if (Platform.OS === 'web') {
      const blobRes = await fetch(normalizedUri);
      const blob = await blobRes.blob();
      const formData = new FormData();
      formData.append('file', blob, fileName);
      Object.entries(parameters).forEach(([k, v]) => formData.append(k, v));

      const response = await fetch(signature.uploadUrl, {
        method: 'POST',
        body: formData,
      });
      status = response.status;
      rawBody = await response.text();
    } else {
      const file = new File(normalizedUri);
      const result = await file.upload(signature.uploadUrl, {
        httpMethod: 'POST',
        uploadType: UploadType.MULTIPART,
        fieldName: 'file',
        mimeType: normalizedMime,
        parameters,
      });
      status = result.status;
      rawBody = result.body;
    }
  } catch (netErr: any) {
    console.warn('[cloudinary-upload] Native upload error:', {
      message: netErr?.message,
      resourceType: signature.resourceType,
      uriScheme: normalizedUri.split(':')[0],
    });
    throw new Error(netErr?.message || 'Could not reach Cloudinary upload server.');
  }

  let json: any = {};
  try {
    json = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    json = {};
  }

  if (status < 200 || status >= 300 || !json?.secure_url) {
    console.warn('[cloudinary-upload] Rejected:', {
      status,
      error: json?.error?.message,
      resourceType: signature.resourceType,
      uriScheme: normalizedUri.split(':')[0],
    });
    throw new Error(json?.error?.message || `Upload failed (HTTP ${status})`);
  }

  return {
    secureUrl: json.secure_url,
    publicId: json.public_id,
    durationSec: typeof json.duration === 'number' ? json.duration : undefined,
    bytes: typeof json.bytes === 'number' ? json.bytes : undefined,
    thumbnailUrl:
      typeof json.secure_url === 'string' && json.resource_type === 'video'
        ? json.secure_url.replace(/\.[^/.]+$/, '.jpg')
        : undefined,
  };
}
