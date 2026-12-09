export const PROJECT_STATUSES = ['draft', 'active', 'completed'] as const;
export type ProjectStatus = typeof PROJECT_STATUSES[number];

export interface Project {
  id: number;
  name: string;
  description: string;
  status: ProjectStatus;
  createdAt: string;
}

export type ProjectFields = Pick<Project, 'name' | 'description' | 'status'>;
export const PROJECT_SORT_FIELDS = ['id', 'name', 'createdAt'] as const;
export const PROJECT_SORT_ORDERS = ['asc', 'desc'] as const;

export interface ProjectListQuery {
  page?: number;
  size?: number;
  status?: ProjectStatus;
  q?: string;
  sort?: typeof PROJECT_SORT_FIELDS[number];
  order?: typeof PROJECT_SORT_ORDERS[number];
}

export interface ProjectPage {
  data: Project[];
  meta: { page: number; size: number; total: number; totalPages: number };
}

export class DuplicateProjectNameError extends Error {}
export class ProjectOwnerNotFoundError extends Error {}

export const PROJECTS_REPOSITORY = Symbol('PROJECTS_REPOSITORY');

export interface ProjectsRepository {
  // Writes must enforce unique names atomically and throw DuplicateProjectNameError on conflict.
  create(project: Omit<Project, 'id'>, ownerId: number): Promise<Project>;
  findAll(query: ProjectListQuery): Promise<ProjectPage>;
  findOne(id: number): Promise<Project | undefined>;
  update(id: number, changes: Partial<ProjectFields>): Promise<Project | undefined>;
  remove(id: number): Promise<boolean>;
}
