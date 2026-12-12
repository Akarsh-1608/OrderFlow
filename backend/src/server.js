import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

let server;

async function startServer() {
  try {
    await connectDB(env.mongodbUri);

    const app = createApp();
    server = app.listen(env.port, () => {
      console.log(`[Server] OrderFlow API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('[Server] Startup aborted:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`[Server] Received ${signal}, shutting down gracefully...`);
  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[Server] Error during shutdown:', err.message);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[UnhandledRejection]', reason);
  shutdown('unhandledRejection');
});

startServer();
