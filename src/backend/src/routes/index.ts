import { Router } from 'express';
import authRoutes from './authRoutes';
import taskRoutes from './taskRoutes';
import projectRoutes from './projectRoutes';
import healthRoutes from './health';

const router = Router();

// Health check endpoint with database connectivity check
router.use('/', healthRoutes);

// API routes
router.use('/auth', authRoutes);
router.use('/tasks', taskRoutes);
router.use('/projects', projectRoutes);

export default router;
