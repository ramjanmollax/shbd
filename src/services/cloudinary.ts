import { callGasApi } from './apiClient';

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Generates responsive Cloudinary URLs with automatic format & quality optimization.
 */
export function getOptimizedImageUrl(url: string, width = 800): string {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width}/`);
  }
  return url;
}

export async function compressImageFile(file: File, maxDimension = 1200): Promise<Blob> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Only JPG, PNG, and WebP images are supported.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Image must be smaller than 5 MB.');
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Image compression failed'));
        },
        'image/webp',
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Invalid image file'));
    };
    img.src = objectUrl;
  });
}

export async function uploadImageToCloudinary(params: {
  file: File;
  cloudName: string;
  uploadPreset?: string;
  gasApiUrl?: string;
  idToken?: string;
  folder?: string;
  onProgress?: (percent: number) => void;
}): Promise<CloudinaryUploadResult> {
  const { file, cloudName, uploadPreset, gasApiUrl, idToken, folder = 'seed-haven-bd', onProgress } = params;

  onProgress?.(10);
  const compressed = await compressImageFile(file);
  onProgress?.(30);

  if (!cloudName) {
    // Fallback local Data URL preview when Cloudinary is not yet configured
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        onProgress?.(100);
        resolve({
          secureUrl: String(reader.result),
          publicId: `local_${Date.now()}`,
          width: 800,
          height: 600,
        });
      };
      reader.onerror = () => reject(new Error('Failed to read image locally'));
      reader.readAsDataURL(compressed);
    });
  }

  const formData = new FormData();
  formData.append('file', compressed, `${Date.now()}.webp`);

  // Prefer signed upload via authenticated Apps Script backend when configured
  if (gasApiUrl && idToken) {
    const sigRes = await callGasApi<{
      cloudName: string;
      apiKey: string;
      timestamp: number;
      folder: string;
      signature: string;
    }>(gasApiUrl, 'POST', 'getCloudinarySignature', { folder }, idToken);

    if (sigRes.ok && sigRes.data) {
      formData.append('api_key', sigRes.data.apiKey);
      formData.append('timestamp', String(sigRes.data.timestamp));
      formData.append('folder', sigRes.data.folder);
      formData.append('signature', sigRes.data.signature);
    } else if (uploadPreset) {
      formData.append('upload_preset', uploadPreset);
      formData.append('folder', folder);
    } else {
      throw new Error(sigRes.error?.message || 'Unable to obtain Cloudinary upload signature');
    }
  } else if (uploadPreset) {
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', folder);
  } else {
    throw new Error('Configure Cloudinary upload preset or Google Apps Script signed upload in Settings.');
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(30 + Math.round((ev.loaded / ev.total) * 65));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const json = JSON.parse(xhr.responseText);
        onProgress?.(100);
        resolve({
          secureUrl: json.secure_url,
          publicId: json.public_id,
          width: json.width,
          height: json.height,
        });
      } else {
        reject(new Error(`Cloudinary upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error uploading image to Cloudinary'));
    xhr.send(formData);
  });
}
