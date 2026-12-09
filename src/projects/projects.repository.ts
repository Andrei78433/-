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

export class DuplicateProjectNameError extends Error {}

export const PROJECTS_REPOSITORY = Symbol('PROJECTS_REPOSITORY');

export interface ProjectsRepository {
  // Writes must enforce unique names atomically and throw DuplicateProjectNameError on conflict.
  create(project: Omit<Project, 'id'>): Promise<Project>;
  findAll(): Promise<Project[]>;
  findOne(id: number): Promise<Project | undefined>;
  update(id: number, changes: Partial<ProjectFields>): Promise<Project | undefined>;
  remove(id: number): Promise<boolean>;
}
