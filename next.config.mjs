/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: [
    '127.0.0.1',
    'localhost',
    '*.run.app',
    '*.aistudio.google.com',
    'ais-dev-v4r5domqbx65dmqzpx6njd-636074089309.asia-east1.run.app',
    'ais-pre-v4r5domqbx65dmqzpx6njd-636074089309.asia-east1.run.app',
  ],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },
  serverExternalPackages: ['mongoose', 'cloudinary'],
};

export default nextConfig;
