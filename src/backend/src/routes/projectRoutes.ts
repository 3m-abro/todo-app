import { Router } from 'express';
import { ProjectController } from '../controllers/projectController';
import { authenticateToken } from '../middleware/auth';
import { validateRequest, createProjectSchema, updateProjectSchema } from '../middleware/validation';

const router = Router();

// All project routes require authentication
router.use(authenticateToken);

// Project CRUD operations
router.get('/', ProjectController.getProjects as any);
router.get('/:id', ProjectController.getProjectById as any);
router.post('/', validateRequest(createProjectSchema), ProjectController.createProject as any);
router.put('/:id', validateRequest(updateProjectSchema), ProjectController.updateProject as any);
router.delete('/:id', ProjectController.deleteProject as any);

export default router;