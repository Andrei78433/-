import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, Project as ProjectRecord } from '../generated/prisma/client';
import { createPrismaClient } from '../prisma/database';
import { DuplicateProjectNameError, Project, ProjectFields, ProjectsRepository } from './projects.repository';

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

  async create(project: Omit<Project, 'id'>): Promise<Project> {
    try {
      const record = await this.db.project.create({
        data: { ...project, createdAt: new Date(project.createdAt) },
      });
      return this.toProject(record);
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  async findAll(): Promise<Project[]> {
    const records = await this.db.project.findMany({ orderBy: { id: 'asc' } });
    return records.map((record) => this.toProject(record));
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
