import { Request, Response } from 'express';
import { ProjectService } from '../services/projectService';
import { asyncHandler } from '../middleware/errorHandler';
import { RequestWithUser } from '../types';

export class ProjectController {
  // Get all projects for the current user
  static getProjects = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const projects = await ProjectService.getProjects(userId);
    
    return res.status(200).json({
      success: true,
      message: 'Projects retrieved successfully',
      data: projects,
      count: projects.length,
    });
  });

  // Get a specific project by ID
  static getProjectById = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params as any;
    const userId = req.user!.id;
    const projectId = parseInt(id, 10);

    if (isNaN(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID',
      });
    }

    const project = await ProjectService.getProject(userId, projectId);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }
    
    return res.status(200).json({
      success: true,
      message: 'Project retrieved successfully',
      data: project,
    });
  });

  // Create a new project
  static createProject = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const userId = req.user!.id;
    const project = await ProjectService.createProject(userId, req.body);
    
    return res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: project,
    });
  });

  // Update an existing project
  static updateProject = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params as any;
    const userId = req.user!.id;
    const projectId = parseInt(id, 10);

    if (isNaN(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID',
      });
    }

    const project = await ProjectService.updateProject(userId, projectId, req.body);
    
    return res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      data: project,
    });
  });

  // Delete a project
  static deleteProject = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { id } = req.params as any;
    const userId = req.user!.id;
    const projectId = parseInt(id, 10);

    if (isNaN(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID',
      });
    }

    await ProjectService.deleteProject(userId, projectId);
    
    return res.status(200).json({
      success: true,
      message: 'Project deleted successfully',
    });
  });
}
