import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CreateProjectDto, UpdateProjectDto } from './project.dto';
import { DuplicateProjectNameError, PROJECTS_REPOSITORY, ProjectFields, ProjectListQuery, ProjectOwnerNotFoundError, ProjectsRepository } from './projects.repository';

@Injectable()
export class ProjectsService {
  constructor(@Inject(PROJECTS_REPOSITORY) private readonly repository: ProjectsRepository) {}

  async create({ name, description = '', status, ownerId }: CreateProjectDto) {
    try {
      return await this.repository.create({ name, description, status, createdAt: new Date().toISOString() }, ownerId);
    } catch (error) {
      if (error instanceof ProjectOwnerNotFoundError) {
        throw new NotFoundException({
          errorCode: 'PROJECT_OWNER_NOT_FOUND',
          message: `User with id ${ownerId} was not found`,
        });
      }
      this.rethrowWriteError(error);
    }
  }

  findAll(query: ProjectListQuery) {
    return this.repository.findAll(query);
  }

  async findOne(id: number) {
    const project = await this.repository.findOne(id);
    if (!project) this.notFound(id);
    return project;
  }

  async update(id: number, { name, description, status }: UpdateProjectDto) {
    const changes: Partial<ProjectFields> = {};
    if (name !== undefined) changes.name = name;
    if (description !== undefined) changes.description = description;
    if (status !== undefined) changes.status = status;
    if (Object.keys(changes).length === 0) {
      throw new BadRequestException({
        errorCode: 'VALIDATION_ERROR',
        message: 'Provide at least one project field',
      });
    }

    try {
      const project = await this.repository.update(id, changes);
      if (!project) this.notFound(id);
      return project;
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  async remove(id: number): Promise<void> {
    if (!(await this.repository.remove(id))) this.notFound(id);
  }

  private rethrowWriteError(error: unknown): never {
    if (error instanceof DuplicateProjectNameError) {
      throw new ConflictException({
        errorCode: 'PROJECT_NAME_CONFLICT',
        message: 'A project with this name already exists',
      });
    }
    throw error;
  }

  private notFound(id: number): never {
    throw new NotFoundException({
      errorCode: 'PROJECT_NOT_FOUND',
      message: `Project with id ${id} was not found`,
    });
  }
}
