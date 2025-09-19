import bcrypt from 'bcryptjs';
import { prisma } from '../config/database';
import { generateTokens, verifyRefreshToken } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { AuthRequest, RegisterRequest, AuthResponse, User } from '../types';

// Constants
const SALT_ROUNDS = 12;
const USER_NOT_FOUND_MESSAGE = 'Invalid email or password';
const USER_EXISTS_MESSAGE = 'User with this email already exists';

export class AuthService {
  /**
   * Register a new user with name, email and password
   * @param data - User registration data
   * @returns Authentication response with tokens and user data
   */
  static async register(data: RegisterRequest): Promise<AuthResponse> {
    const { email, password, name } = data;

    // Check if user already exists
    const existingUser = await this.findUserByEmail(email);
    if (existingUser) {
      throw createError(USER_EXISTS_MESSAGE, 409);
    }

    // Hash password and create user
    const passwordHash = await this.hashPassword(password);
    const user = await this.createUser(name, email, passwordHash);

    // Generate authentication tokens
    const tokens = generateTokens(user.id, user.email);

    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Authenticate user with email and password
   * @param data - User login credentials
   * @returns Authentication response with tokens and user data
   */
  static async login(data: AuthRequest): Promise<AuthResponse> {
    const { email, password } = data;

    // Find user by email
    const user = await this.findUserByEmail(email);
    if (!user) {
      throw createError(USER_NOT_FOUND_MESSAGE, 401);
    }

    // Verify password
    const isPasswordValid = await this.verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      throw createError(USER_NOT_FOUND_MESSAGE, 401);
    }

    // Generate authentication tokens
    const tokens = generateTokens(user.id, user.email);

    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Refresh access token using refresh token
   * @param refreshToken - Valid refresh token
   * @returns New access token
   */
  static async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      
      // Verify user still exists
      const user = await this.findUserById(decoded.userId);
      if (!user) {
        throw createError('User not found', 404);
      }

      // Generate new access token
      const { accessToken } = generateTokens(user.id, user.email);
      return { accessToken };
    } catch (error) {
      throw createError('Invalid refresh token', 401);
    }
  }

  /**
   * Get user by ID
   * @param id - User ID
   * @returns User data
   */
  static async getUserById(id: number): Promise<User> {
    const user = await this.findUserById(id);
    if (!user) {
      throw createError('User not found', 404);
    }
    return user;
  }

  /**
   * Update user profile
   * @param id - User ID
   * @param data - Update data
   * @returns Updated user data
   */
  static async updateUser(id: number, data: { name?: string; email?: string; theme?: string }): Promise<User> {
    const user = await this.findUserById(id);
    if (!user) {
      throw createError('User not found', 404);
    }

    // Check if email is being changed and if it's already taken
    if (data.email && data.email !== user.email) {
      const existingUser = await this.findUserByEmail(data.email);
      if (existingUser) {
        throw createError('Email already in use', 409);
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.email && { email: data.email }),
        ...(data.theme && { theme: data.theme }),
      },
    });

    return updatedUser;
  }

  // Private helper methods

  /**
   * Find user by email address
   * @param email - User email
   * @returns User data or null
   */
  private static async findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  /**
   * Find user by ID
   * @param id - User ID
   * @returns User data or null
   */
  private static async findUserById(id: number) {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  /**
   * Hash password using bcrypt
   * @param password - Plain text password
   * @returns Hashed password
   */
  private static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  /**
   * Verify password against hash
   * @param password - Plain text password
   * @param hash - Hashed password
   * @returns True if password matches
   */
  private static async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Create new user in database
   * @param name - User name
   * @param email - User email
   * @param passwordHash - Hashed password
   * @returns Created user data
   */
  private static async createUser(name: string, email: string, passwordHash: string) {
    return prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
    });
  }

  /**
   * Change user password
   * @param userId - User ID
   * @param currentPassword - Current password
   * @param newPassword - New password
   * @returns Promise<void>
   */
  static async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.findUserById(userId);
    if (!user) {
      throw createError('User not found', 404);
    }

    // Verify current password
    const isCurrentPasswordValid = await this.verifyPassword(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      throw createError('Current password is incorrect', 400);
    }

    // Hash new password
    const newPasswordHash = await this.hashPassword(newPassword);

    // Update password in database
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });
  }

  /**
   * Sanitize user data for response
   * @param user - User data from database
   * @returns Sanitized user data
   */
  private static sanitizeUser(user: User) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      theme: user.theme,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}