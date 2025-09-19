import { PrismaClient } from '@prisma/client';
import logger from '../utils/logger';

export abstract class BaseService {
  protected prisma: PrismaClient;
  protected logger: typeof logger;

  constructor() {
    this.prisma = new PrismaClient();
    this.logger = logger;
  }

  /**
   * Handle database errors consistently
   */
  protected handleDatabaseError(error: any, operation: string): never {
    this.logger.error(`Database error during ${operation}:`, error);
    
    if (error.code === 'P2002') {
      throw new Error('A record with this information already exists');
    }
    
    if (error.code === 'P2025') {
      throw new Error('Record not found');
    }
    
    if (error.code === 'P2003') {
      throw new Error('Foreign key constraint failed');
    }
    
    if (error.code === 'P2014') {
      throw new Error('Invalid ID provided');
    }
    
    throw new Error(`Database operation failed: ${error.message}`);
  }

  /**
   * Validate user ownership of a resource
   */
  protected async validateOwnership(
    resourceId: number,
    userId: number,
    resourceType: 'task' | 'project' | 'subtask'
  ): Promise<boolean> {
    try {
      let resource;
      
      switch (resourceType) {
        case 'task':
          resource = await this.prisma.task.findUnique({
            where: { id: resourceId },
            select: { userId: true }
          });
          break;
        case 'project':
          resource = await this.prisma.project.findUnique({
            where: { id: resourceId },
            select: { userId: true }
          });
          break;
        case 'subtask':
          resource = await this.prisma.subtask.findUnique({
            where: { id: resourceId },
            select: { task: { select: { userId: true } } }
          });
          return resource?.task.userId === userId;
      }
      
      return resource?.userId === userId;
    } catch (error) {
      this.handleDatabaseError(error, `validateOwnership for ${resourceType}`);
    }
  }

  /**
   * Create pagination metadata
   */
  protected createPaginationMetadata(
    page: number,
    limit: number,
    total: number
  ) {
    const totalPages = Math.ceil(total / limit);
    
    return {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    };
  }

  /**
   * Validate pagination parameters
   */
  protected validatePagination(page: number, limit: number): void {
    if (page < 1) {
      throw new Error('Page number must be greater than 0');
    }
    
    if (limit < 1 || limit > 100) {
      throw new Error('Limit must be between 1 and 100');
    }
  }

  /**
   * Create search conditions for text fields
   */
  protected createSearchConditions(searchTerm: string, fields: string[]) {
    if (!searchTerm) return {};
    
    return {
      OR: fields.map(field => ({
        [field]: {
          contains: searchTerm,
          mode: 'insensitive' as const
        }
      }))
    };
  }

  /**
   * Create date range conditions
   */
  protected createDateRangeConditions(
    startDate?: string,
    endDate?: string,
    field: string = 'createdAt'
  ) {
    const conditions: any = {};
    
    if (startDate) {
      conditions[field] = {
        ...conditions[field],
        gte: new Date(startDate)
      };
    }
    
    if (endDate) {
      conditions[field] = {
        ...conditions[field],
        lte: new Date(endDate)
      };
    }
    
    return conditions;
  }

  /**
   * Create sorting conditions
   */
  protected createSortConditions(
    sortBy?: string,
    sortOrder: 'asc' | 'desc' = 'desc'
  ) {
    if (!sortBy) return { createdAt: 'desc' };
    
    return {
      [sortBy]: sortOrder
    };
  }

  /**
   * Log service method execution
   */
  protected logMethodExecution(
    methodName: string,
    params: any,
    startTime: number
  ): void {
    const executionTime = Date.now() - startTime;
    this.logger.info(`${methodName} executed in ${executionTime}ms`, { params });
  }

  /**
   * Clean up resources
   */
  public async cleanup(): Promise<void> {
    await this.prisma.$disconnect();
  }

  /**
   * Health check for the service
   */
  public async healthCheck(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      this.logger.error('Health check failed:', error);
      return false;
    }
  }
}
