import mongoose from 'mongoose';

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose | null> | null;
  isConnected: boolean;
  lastAttempt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __lakhalajMongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.__lakhalajMongooseCache || {
  conn: null,
  promise: null,
  isConnected: false,
  lastAttempt: 0,
};
globalThis.__lakhalajMongooseCache = cached;

const RETRY_COOLDOWN_MS = 30000;

export async function connectDB(): Promise<boolean> {
  if (cached.isConnected && mongoose.connection.readyState === 1) {
    return true;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    cached.isConnected = false;
    return false;
  }

  // Avoid blocking every request if Atlas is temporarily unreachable (e.g. IP whitelist pending)
  const now = Date.now();
  if (!cached.isConnected && cached.lastAttempt > 0 && now - cached.lastAttempt < RETRY_COOLDOWN_MS) {
    return false;
  }

  if (!cached.promise) {
    cached.lastAttempt = now;
    mongoose.set('strictQuery', false);
    cached.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 4000,
        connectTimeoutMS: 4000,
        bufferCommands: false,
      })
      .then((m) => {
        cached.conn = m;
        cached.isConnected = m.connection.readyState === 1;
        console.log(`✅ MongoDB Atlas Connected: ${m.connection.host}/${m.connection.name}`);
        return m;
      })
      .catch((error: any) => {
        const safeMsg = String(error?.message || '').replace(
          /mongodb(\+srv)?:\/\/[^@]+@/g,
          'mongodb$1://***:***@'
        );
        console.warn(`⚠️ MongoDB unavailable (${safeMsg}). Using persistent fallback store.`);
        cached.isConnected = false;
        cached.promise = null;
        return null;
      });
  }

  const res = await cached.promise;
  return !!(res && res.connection.readyState === 1);
}

export function isDbConnected(): boolean {
  return cached.isConnected && mongoose.connection.readyState === 1;
}

export default connectDB;
