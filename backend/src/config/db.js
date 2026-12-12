import mongoose from 'mongoose';

const READY_STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Establishes a MongoDB connection using Mongoose and registers error listeners.
 */
export async function connectDB(uri) {
  try {
    mongoose.connection.on('error', (err) => {
      console.error('[MongoDB] Connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] Disconnected from database');
    });

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error('[MongoDB] Initial connection failed:', err.message);
    throw err;
  }
}

/**
 * Gracefully closes the active Mongoose connection during server shutdown.
 */
export async function disconnectDB() {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log('[MongoDB] Connection closed gracefully');
    }
  } catch (err) {
    console.error('[MongoDB] Error closing connection:', err.message);
  }
}

/**
 * Returns the human-readable connection state for health checks.
 */
export function getDbStatus() {
  return READY_STATE_MAP[mongoose.connection.readyState] || 'unknown';
}
