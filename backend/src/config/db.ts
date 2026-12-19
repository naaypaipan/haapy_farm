import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer: { stop: () => Promise<boolean>; getUri: () => string } | null = null;
let connectedMode: 'mongodb' | 'memory' | null = null;

async function startMemoryMongo(): Promise<string> {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'happy_farm' },
  });
  return memoryServer.getUri();
}

export async function connectDatabase(options?: {
  forceMemory?: boolean;
}): Promise<{ mode: 'mongodb' | 'memory'; uri: string }> {
  if (mongoose.connection.readyState === 1 && connectedMode) {
    return { mode: connectedMode, uri: mongoose.connection.host };
  }

  if (options?.forceMemory || env.USE_MEMORY_DB === 'true') {
    const uri = await startMemoryMongo();
    await mongoose.connect(uri);
    connectedMode = 'memory';
    return { mode: 'memory', uri };
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: env.USE_MEMORY_DB === 'auto' ? 2500 : 10000,
    });
    connectedMode = 'mongodb';
    return { mode: 'mongodb', uri: env.MONGODB_URI };
  } catch (error) {
    if (env.USE_MEMORY_DB === 'auto' && env.NODE_ENV !== 'production') {
      console.warn(
        '[DB] Local/Atlas MongoDB unreachable — falling back to in-memory MongoDB for development.'
      );
      const uri = await startMemoryMongo();
      await mongoose.connect(uri);
      connectedMode = 'memory';
      return { mode: 'memory', uri };
    }
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connectedMode = null;
}

export function getDatabaseMode(): 'mongodb' | 'memory' | null {
  return connectedMode;
}
