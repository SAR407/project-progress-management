import http from 'http';
import { createApp } from './app';
import { connectToDatabase, disconnectFromDatabase } from './config/database';
import { env } from './config/env';
import { MongoCalendarRepository } from './repositories/mongo/MongoCalendarRepository';
import { MongoProjectRepository } from './repositories/mongo/MongoProjectRepository';
import { MongoTaskRepository } from './repositories/mongo/MongoTaskRepository';
import { seedIfEmpty } from './seed/seedRunner';

async function startServer(): Promise<void> {
  // Connect to local Docker MongoDB before accepting traffic; fail fast if unavailable
  await connectToDatabase(env.mongoUri);

  const projectRepo = new MongoProjectRepository();
  const taskRepo = new MongoTaskRepository();
  const calendarRepo = new MongoCalendarRepository();

  await seedIfEmpty(projectRepo, taskRepo, calendarRepo);

  const app = createApp({
    projectRepo,
    taskRepo,
    calendarRepo,
    usesDatabase: true
  });

  const server = http.createServer(app);

  server.listen(env.port, () => {
    console.log(`[Server] Duration Progress API listening on http://localhost:${env.port}`);
  });

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);

    server.close(async (closeErr) => {
      if (closeErr) {
        console.error('[Server] Error closing HTTP server:', closeErr);
      }
      try {
        await disconnectFromDatabase();
        process.exit(closeErr ? 1 : 0);
      } catch (dbErr) {
        console.error('[Server] Error disconnecting from MongoDB:', dbErr);
        process.exit(1);
      }
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

startServer().catch((err) => {
  console.error('[Server] Startup aborted because database or initialization failed:', err);
  process.exit(1);
});
