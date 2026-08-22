import { randomUUID } from 'node:crypto';

import type { CreateProjectInput } from '../contracts/project.js';

export type Project = {
  id: string;
  title: string;
};

export interface ProjectRepository {
  create(input: CreateProjectInput): Promise<Project>;
}

export class InMemoryProjectRepository implements ProjectRepository {
  private readonly projects = new Map<string, Project>();

  async create(input: CreateProjectInput): Promise<Project> {
    const project = {
      id: randomUUID(),
      title: input.title,
    };

    this.projects.set(project.id, project);
    return project;
  }

  count(): number {
    return this.projects.size;
  }
}
