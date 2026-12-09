import { createPrismaClient } from './database';

async function seed() {
  const client = createPrismaClient();
  try {
    await client.$transaction(async (db) => {
      const user = await db.user.upsert({
        where: { email: 'demo@studyflow.example' },
        create: { email: 'demo@studyflow.example', name: 'Демо користувач' },
        update: {},
      });
      const project = await db.project.upsert({
        where: { name: 'StudyFlow Demo' },
        create: { name: 'StudyFlow Demo', description: 'Демонстраційний проєкт', status: 'active' },
        update: {},
      });
      await db.membership.upsert({
        where: { projectId_userId: { projectId: project.id, userId: user.id } },
        create: { projectId: project.id, userId: user.id, role: 'owner' },
        update: {},
      });
      const task = { projectId: project.id, title: 'Підготувати макет' };
      if (!(await db.task.findFirst({ where: task }))) {
        await db.task.create({ data: { ...task, dueDate: new Date('2027-01-20T00:00:00Z') } });
      }
    });
  } finally {
    await client.$disconnect();
  }
}

void seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
