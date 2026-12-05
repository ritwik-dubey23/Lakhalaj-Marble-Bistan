import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config();

let cloud_name = process.env.CLOUDINARY_CLOUD_NAME || '';
let api_key = process.env.CLOUDINARY_API_KEY || '';
let api_secret = process.env.CLOUDINARY_API_SECRET || '';

const cloudinaryUrl = process.env.CLOUDINARY_URL;

if (cloudinaryUrl) {
  try {
    const urlPattern = /^cloudinary:\/\/([^:]+):([^@]+)@([^\/\s?#]+)/;
    const match = cloudinaryUrl.match(urlPattern);
    if (match) {
      api_key = api_key || match[1];
      api_secret = api_secret || match[2];
      cloud_name = cloud_name || match[3];
    }
  } catch (err) {
    console.error('Error parsing CLOUDINARY_URL:', err);
  }
}

if (cloud_name && api_key && api_secret) {
  cloudinary.config({
    cloud_name,
    api_key,
    api_secret,
    secure: true,
  });
} else if (cloudinaryUrl) {
  cloudinary.config({
    cloudinary_url: cloudinaryUrl,
    secure: true,
  });
}

export const isCloudinaryConfigured = (): boolean => {
  const currentConfig = cloudinary.config();
  if (currentConfig.cloud_name && currentConfig.api_key && currentConfig.api_secret) {
    return true;
  }
  if (process.env.CLOUDINARY_URL && process.env.CLOUDINARY_URL.startsWith('cloudinary://')) {
    return true;
  }
  return !!(
    (process.env.CLOUDINARY_CLOUD_NAME || cloud_name) &&
    (process.env.CLOUDINARY_API_KEY || api_key) &&
    (process.env.CLOUDINARY_API_SECRET || api_secret)
  );
};

export default cloudinary;
