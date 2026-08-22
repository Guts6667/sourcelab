import type { PrismaClient } from '../generated/prisma/client.js';
import type { CreateProjectInput } from '../contracts/project.js';
import type { Project, ProjectRepository } from './project.js';

export class PrismaProjectRepository implements ProjectRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateProjectInput): Promise<Project> {
    const row = await this.prisma.project.create({
      data: { title: input.title },
    });

    return { id: row.id, title: row.title };
  }
}
