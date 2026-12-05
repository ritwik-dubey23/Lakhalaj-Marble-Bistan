import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

let isConnected = false;
let reconnectTimer: NodeJS.Timeout | null = null;

export const connectDB = async (): Promise<boolean> => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/lakhalaj_marble';

  if (!process.env.MONGODB_URI) {
    console.log('ℹ️ MONGODB_URI not provided in environment. Using fallback persistent store for development.');
  }

  try {
    mongoose.set('strictQuery', false);
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
      connectTimeoutMS: 3000,
    });

    isConnected = conn.connection.readyState === 1;
    console.log(`✅ MongoDB Atlas Connected: ${conn.connection.host}/${conn.connection.name}`);
    if (reconnectTimer) {
      clearInterval(reconnectTimer);
      reconnectTimer = null;
    }
    return true;
  } catch (error: any) {
    // Sanitize any potential credentials from error output before logging
    const safeMsg = (error.message || '').replace(
      /mongodb(\+srv)?:\/\/[^@]+@/g,
      'mongodb$1://***:***@'
    );
    console.warn(`⚠️ MongoDB Atlas pending (${safeMsg}). Running with high-fidelity persistent fallback store.`);
    isConnected = false;

    // Automatic background reconnect every 45s so when Atlas IP is whitelisted, it connects automatically without restarting
    if (!reconnectTimer && process.env.MONGODB_URI) {
      reconnectTimer = setInterval(async () => {
        if (isConnected) {
          if (reconnectTimer) clearInterval(reconnectTimer);
          return;
        }
        try {
          const conn = await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 3000,
            connectTimeoutMS: 3000,
          });
          if (conn.connection.readyState === 1) {
            isConnected = true;
            console.log(`✅ MongoDB Atlas Connected (auto-reconnected): ${conn.connection.host}/${conn.connection.name}`);
            if (reconnectTimer) {
              clearInterval(reconnectTimer);
              reconnectTimer = null;
            }
          }
        } catch {
          // Keep persistent fallback store active
        }
      }, 45000);
    }

    return false;
  }
};

export const isDbConnected = (): boolean => isConnected;

export default connectDB;
