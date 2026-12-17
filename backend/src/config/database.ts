import mongoose from 'mongoose';
import { env } from './env';

export async function connectToDatabase(uri: string = env.mongoUri): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);

  try {
    const connection = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000
    });

    console.log(`[Database] Connected successfully to MongoDB at ${connection.connection.host}:${connection.connection.port}/${connection.connection.name}`);
    return connection;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Database] Failed to connect to MongoDB (${uri}): ${message}`);
    console.error('[Database] Ensure Docker MongoDB is running: docker compose up -d');
    throw error;
  }
}

export async function disconnectFromDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[Database] Disconnected gracefully from MongoDB');
  }
}

export function getDatabaseHealth(): { connected: boolean; readyState: number; stateLabel: string } {
  const states: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    readyState,
    stateLabel: states[readyState] || 'unknown'
  };
}
