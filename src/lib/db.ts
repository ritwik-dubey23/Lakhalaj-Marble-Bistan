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

const RETRY_COOLDOWN_MS = 5000;

mongoose.set('bufferCommands', false);
mongoose.set('strictQuery', false);

export async function connectDB(forceRetry = false): Promise<boolean> {
  if (cached.isConnected && mongoose.connection.readyState === 1) {
    return true;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    cached.isConnected = false;
    return false;
  }

  // Avoid blocking every read request if Atlas is temporarily unreachable,
  // but allow write operations (forceRetry = true) to attempt reconnecting immediately.
  const now = Date.now();
  if (
    !forceRetry &&
    !cached.isConnected &&
    cached.lastAttempt > 0 &&
    now - cached.lastAttempt < RETRY_COOLDOWN_MS
  ) {
    return false;
  }

  if (!cached.promise) {
    cached.lastAttempt = now;
    cached.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 30000,
        bufferCommands: false,
      })
      .then((m) => {
        cached.conn = m;
        cached.isConnected = m.connection.readyState === 1;
        cached.promise = null;
        if (m.connection.listenerCount('disconnected') === 0) {
          m.connection.on('disconnected', () => {
            cached.isConnected = false;
            cached.promise = null;
          });
        }
        console.log(`✅ MongoDB Connected: ${m.connection.host}/${m.connection.name}`);
        return m;
      })
      .catch((error: any) => {
        const safeMsg = String(error?.message || '').replace(
          /mongodb(\+srv)?:\/\/[^@]+@/g,
          'mongodb$1://***:***@'
        );
        console.warn(`⚠️ MongoDB unavailable (${safeMsg}).`);
        cached.isConnected = false;
        cached.promise = null;
        return null;
      });
  }

  const res = await cached.promise;
  const ready = !!(res && res.connection.readyState === 1);
  cached.isConnected = ready;
  return ready;
}

export function isDbConnected(): boolean {
  return cached.isConnected && mongoose.connection.readyState === 1;
}

export default connectDB;
