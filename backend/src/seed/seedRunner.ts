import { connectToDatabase, disconnectFromDatabase } from '../config/database';
import {
  ICalendarRepository,
  IProjectRepository,
  ITaskRepository
} from '../repositories/interfaces';
import { MongoCalendarRepository } from '../repositories/mongo/MongoCalendarRepository';
import { MongoProjectRepository } from '../repositories/mongo/MongoProjectRepository';
import { MongoTaskRepository } from '../repositories/mongo/MongoTaskRepository';
import {
  SAMPLE_CALENDAR,
  SAMPLE_PROJECT,
  SAMPLE_TASKS
} from './sampleData';

export async function seedIfEmpty(
  projectRepo: IProjectRepository,
  taskRepo: ITaskRepository,
  calendarRepo: ICalendarRepository
): Promise<boolean> {
  const existingCount = await projectRepo.countAllIncludingDeleted();
  if (existingCount > 0) {
    return false;
  }

  const project = await projectRepo.create(SAMPLE_PROJECT);
  await calendarRepo.upsert(project.projectId, SAMPLE_CALENDAR);
  await taskRepo.createMany(project.projectId, SAMPLE_TASKS);
  console.log(
    `[Seed] Seeded initial demonstration project "${project.projectName}" (${SAMPLE_TASKS.length} tasks).`
  );
  return true;
}

async function runCliSeed(): Promise<void> {
  try {
    await connectToDatabase();
    const seeded = await seedIfEmpty(
      new MongoProjectRepository(),
      new MongoTaskRepository(),
      new MongoCalendarRepository()
    );
    if (!seeded) {
      console.log('[Seed] Projects collection is not empty; skipping seed.');
    }
  } finally {
    await disconnectFromDatabase();
  }
}

if (require.main === module) {
  runCliSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}
