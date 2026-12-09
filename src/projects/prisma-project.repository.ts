import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, Project as ProjectRecord } from '../generated/prisma/client';
import { createPrismaClient } from '../prisma/database';
import { DuplicateProjectNameError, Project, ProjectFields, ProjectListQuery, ProjectOwnerNotFoundError, ProjectPage, ProjectsRepository } from './projects.repository';

@Injectable()
export class PrismaProjectRepository implements ProjectsRepository, OnModuleInit, OnModuleDestroy {
  private client?: ReturnType<typeof createPrismaClient>;

  private get db() {
    return this.client ??= createPrismaClient();
  }

  async onModuleInit(): Promise<void> {
    await this.db.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.$disconnect();
  }

  async create(project: Omit<Project, 'id'>, ownerId: number): Promise<Project> {
    try {
      return await this.db.$transaction(async (tx) => {
        const record = await tx.project.create({
          data: { ...project, createdAt: new Date(project.createdAt) },
        });
        await tx.membership.create({
          data: { projectId: record.id, userId: ownerId, role: 'owner' },
        });
        return this.toProject(record);
      });
    } catch (error) {
      // The user is the only external foreign key in this transaction.
      if (this.hasCode(error, 'P2003')) throw new ProjectOwnerNotFoundError();
      this.rethrowWriteError(error);
    }
  }

  async findAll({ page = 1, size = 10, status, q, sort = 'id', order = 'asc' }: ProjectListQuery): Promise<ProjectPage> {
    const where: Prisma.ProjectWhereInput = {};
    if (status !== undefined) where.status = status;
    if (q !== undefined) {
      const literal = q.replace(/[\\%_]/g, '\\$&');
      where.name = { contains: literal, mode: 'insensitive' };
    }

    const skip = (page - 1) * size;
    const orderBy: Prisma.ProjectOrderByWithRelationInput[] = [{ [sort]: order }];
    if (sort !== 'id') orderBy.push({ id: order });

    return this.db.$transaction(async (tx) => {
      const total = await tx.project.count({ where });
      const records = skip < total
        ? await tx.project.findMany({ where, orderBy, skip, take: size })
        : [];
      return {
        data: records.map((record) => this.toProject(record)),
        meta: { page, size, total, totalPages: Math.ceil(total / size) },
      };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  }

  async findOne(id: number): Promise<Project | undefined> {
    const record = await this.db.project.findUnique({ where: { id: BigInt(id) } });
    return record ? this.toProject(record) : undefined;
  }

  async update(id: number, changes: Partial<ProjectFields>): Promise<Project | undefined> {
    try {
      const record = await this.db.project.update({ where: { id: BigInt(id) }, data: changes });
      return this.toProject(record);
    } catch (error) {
      if (this.hasCode(error, 'P2025')) return undefined;
      this.rethrowWriteError(error);
    }
  }

  async remove(id: number): Promise<boolean> {
    const { count } = await this.db.project.deleteMany({ where: { id: BigInt(id) } });
    return count === 1;
  }

  private toProject({ id, name, description, status, createdAt }: ProjectRecord): Project {
    const numericId = Number(id);
    if (!Number.isSafeInteger(numericId)) throw new RangeError('Project ID exceeds the HTTP numeric range');

    return { id: numericId, name, description, status, createdAt: createdAt.toISOString() };
  }

  private hasCode(error: unknown, code: string): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
  }

  private rethrowWriteError(error: unknown): never {
    if (this.hasCode(error, 'P2002')) throw new DuplicateProjectNameError();
    throw error;
  }
}
