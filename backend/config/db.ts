import mongoose from 'mongoose';

let mongoConnected = false;

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export async function connectDatabase(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    mongoConnected = false;
    console.log('[Movie Love DB] MONGODB_URI not set — running with local file-backed data store.');
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    mongoConnected = true;
    console.log('[Movie Love DB] Connected to MongoDB successfully.');
    return true;
  } catch (err) {
    mongoConnected = false;
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.warn(`[Movie Love DB] MongoDB connection unavailable (${message}) — falling back to local store.`);
    return false;
  }
}
