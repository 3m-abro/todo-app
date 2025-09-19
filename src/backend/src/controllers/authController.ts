import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthService } from '../services/authService';
import { RequestWithUser } from '../types';
import { BaseController } from './BaseController';

export class AuthController extends BaseController {
  static register = asyncHandler(async (req: Request, res: Response) => {
    const result = await AuthService.register(req.body);
    
    res.status(201).json(
      AuthController.prototype.createSuccessResponse(result, 'User registered successfully', 201)
    );
  });

  static login = asyncHandler(async (req: Request, res: Response) => {
    const result = await AuthService.login(req.body);
    
    res.status(200).json(
      AuthController.prototype.createSuccessResponse(result, 'Login successful')
    );
  });

  static refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    
    if (!AuthController.prototype.validateRequiredFields({ refreshToken }, ['refreshToken'], res)) {
      return;
    }

    const result = await AuthService.refreshToken(refreshToken);
    
    return res.status(200).json(
      AuthController.prototype.createSuccessResponse(result, 'Token refreshed successfully')
    );
  });

  static getProfile = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const user = await AuthService.getUserById(req.user!.id);
    
    res.status(200).json(
      AuthController.prototype.createSuccessResponse(
        {
          id: user.id,
          name: user.name,
          email: user.email,
          theme: user.theme,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        'Profile retrieved successfully'
      )
    );
  });

  static updateProfile = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const user = await AuthService.updateUser(req.user!.id, req.body);
    
    res.status(200).json(
      AuthController.prototype.createSuccessResponse(
        {
          id: user.id,
          name: user.name,
          email: user.email,
          theme: user.theme,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        'Profile updated successfully'
      )
    );
  });

  static changePassword = asyncHandler(async (req: RequestWithUser, res: Response) => {
    const { currentPassword, newPassword } = req.body;
    
    await AuthService.changePassword(req.user!.id, currentPassword, newPassword);
    
    res.status(200).json(
      AuthController.prototype.createSuccessResponse(null, 'Password changed successfully')
    );
  });

  static logout = asyncHandler(async (req: RequestWithUser, res: Response) => {
    // In a real application, you might want to blacklist the refresh token
    // For now, we'll just return a success message
    res.status(200).json(
      AuthController.prototype.createSuccessResponse(null, 'Logout successful')
    );
  });
}
