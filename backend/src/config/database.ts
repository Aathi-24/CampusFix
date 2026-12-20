import mongoose from 'mongoose';
import { env } from './env';

let connectionPromise: Promise<typeof mongoose> | null = null;

export async function connectDatabase(uri: string = env.MONGODB_URI): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  try {
    mongoose.set('strictQuery', true);
    if (!connectionPromise) {
      connectionPromise = mongoose.connect(uri);
    }
    await connectionPromise;
    console.log(`✅ MongoDB connected: ${mongoose.connection.host}`);
  } catch (error) {
    connectionPromise = null;
    console.error('❌ MongoDB connection failed:', error);
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  connectionPromise = null;
  await mongoose.disconnect();
}
