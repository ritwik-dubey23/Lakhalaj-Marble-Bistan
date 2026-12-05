import connectDB, { isDbConnected } from '@/lib/db';
import { isCloudinaryConfigured } from '@/lib/cloudinary';
import { apiSuccess } from '@/lib/apiHelpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  await connectDB();
  return apiSuccess({
    status: 'ok',
    database: isDbConnected() ? 'mongodb' : 'fallback',
    storage: isCloudinaryConfigured() ? 'cloudinary' : 'local',
    timestamp: new Date().toISOString(),
  });
}
