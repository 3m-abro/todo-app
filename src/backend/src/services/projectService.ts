import { PrismaClient } from '@prisma/client';
import { CreateProjectRequest, UpdateProjectRequest, Project } from '../types';

const prisma = new PrismaClient();

export class ProjectService {
  static async createProject(userId: number, data: CreateProjectRequest): Promise<Project> {
    const project = await prisma.project.create({
      data: {
        userId,
        name: data.name,
        description: data.description || null,
        color: data.color || '#3b82f6',
      },
    });

    return {
      id: project.id,
      userId: project.userId,
      name: project.name,
      description: project.description,
      color: project.color,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
  }

  static async getProjects(userId: number): Promise<Project[]> {
    const projects = await prisma.project.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return projects.map(project => ({
      id: project.id,
      userId: project.userId,
      name: project.name,
      description: project.description,
      color: project.color,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    }));
  }

  static async getProject(userId: number, projectId: number): Promise<Project | null> {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) return null;

    return {
      id: project.id,
      userId: project.userId,
      name: project.name,
      description: project.description,
      color: project.color,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
  }

  static async updateProject(userId: number, projectId: number, data: UpdateProjectRequest): Promise<Project | null> {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) return null;

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description || null;
    if (data.color !== undefined) updateData.color = data.color;

    const updatedProject = await prisma.project.update({
      where: { id: projectId },
      data: updateData,
    });

    return {
      id: updatedProject.id,
      userId: updatedProject.userId,
      name: updatedProject.name,
      description: updatedProject.description,
      color: updatedProject.color,
      createdAt: updatedProject.createdAt,
      updatedAt: updatedProject.updatedAt,
    };
  }

  static async deleteProject(userId: number, projectId: number): Promise<boolean> {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) return false;

    await prisma.project.delete({
      where: { id: projectId },
    });

    return true;
  }

  static async getProjectStats(userId: number, projectId: number) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) return null;

    const [totalTasks, completedTasks, pendingTasks, overdueTasks] = await Promise.all([
      prisma.task.count({
        where: { projectId, userId },
      }),
      prisma.task.count({
        where: { projectId, userId, completed: true },
      }),
      prisma.task.count({
        where: { projectId, userId, completed: false },
      }),
      prisma.task.count({
        where: {
          projectId,
          userId,
          completed: false,
          dueDate: { lt: new Date() },
        },
      }),
    ]);

    return {
      project: {
        id: project.id,
        name: project.name,
        description: project.description,
        color: project.color,
      },
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    };
  }
}
