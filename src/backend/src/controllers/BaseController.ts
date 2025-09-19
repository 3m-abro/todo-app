import { Request, Response } from 'express';
import { createError } from '../middleware/errorHandler';

export abstract class BaseController {
  /**
   * Validates and parses ID parameter from request
   * @param id - ID string from request params
   * @param res - Express response object
   * @returns Parsed ID number or null if invalid
   */
  protected validateId(id: string, res: Response): number | null {
    const numId = parseInt(id, 10);
    if (isNaN(numId) || numId <= 0) {
      res.status(400).json(this.createErrorResponse('Invalid ID format', 400));
      return null;
    }
    return numId;
  }

  /**
   * Creates a standardized success response
   * @param data - Response data
   * @param message - Success message
   * @param statusCode - HTTP status code
   * @returns Standardized success response
   */
  protected createSuccessResponse(
    data: any, 
    message: string = 'Success', 
    statusCode: number = 200
  ) {
    return {
      success: true,
      message,
      data,
      statusCode,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Creates a standardized error response
   * @param message - Error message
   * @param statusCode - HTTP status code
   * @param details - Additional error details
   * @returns Standardized error response
   */
  protected createErrorResponse(
    message: string, 
    statusCode: number = 500, 
    details?: any
  ) {
    const response: any = {
      success: false,
      message,
      statusCode,
      timestamp: new Date().toISOString(),
    };

    if (details) {
      response.details = details;
    }

    return response;
  }

  /**
   * Validates required fields in request body
   * @param body - Request body
   * @param requiredFields - Array of required field names
   * @param res - Express response object
   * @returns True if valid, false if invalid
   */
  protected validateRequiredFields(
    body: any, 
    requiredFields: string[], 
    res: Response
  ): boolean {
    const missingFields = requiredFields.filter(field => 
      body[field] === undefined || body[field] === null || body[field] === ''
    );

    if (missingFields.length > 0) {
      res.status(400).json(this.createErrorResponse(
        `Missing required fields: ${missingFields.join(', ')}`,
        400,
        { missingFields }
      ));
      return false;
    }

    return true;
  }

  /**
   * Validates array of IDs
   * @param ids - Array of ID strings
   * @param res - Express response object
   * @returns Array of parsed IDs or null if invalid
   */
  protected validateIdArray(ids: string[], res: Response): number[] | null {
    const parsedIds = ids.map(id => parseInt(id, 10));
    const invalidIds = parsedIds.filter(id => isNaN(id) || id <= 0);

    if (invalidIds.length > 0) {
      res.status(400).json(this.createErrorResponse(
        'Invalid ID format in array',
        400,
        { invalidIds }
      ));
      return null;
    }

    return parsedIds;
  }

  /**
   * Handles async controller methods with error catching
   * @param fn - Async controller function
   * @returns Wrapped function with error handling
   */
  protected asyncHandler(fn: Function) {
    return (req: Request, res: Response, next: Function) => {
      Promise.resolve(fn(req, res, next)).catch((reason: any) => next(reason));
    };
  }

  /**
   * Creates pagination metadata
   * @param page - Current page number
   * @param limit - Items per page
   * @param total - Total number of items
   * @returns Pagination metadata
   */
  protected createPaginationMeta(page: number, limit: number, total: number) {
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return {
      page,
      limit,
      total,
      totalPages,
      hasNextPage,
      hasPrevPage,
    };
  }

  /**
   * Validates pagination parameters
   * @param page - Page number
   * @param limit - Items per page
   * @param maxLimit - Maximum allowed limit
   * @returns Normalized pagination parameters
   */
  protected validatePagination(
    page?: string | number, 
    limit?: string | number, 
    maxLimit: number = 100
  ) {
    const pageNum = Math.max(1, parseInt(String(page || 1), 10) || 1);
    const limitNum = Math.min(
      maxLimit, 
      Math.max(1, parseInt(String(limit || 50), 10) || 50)
    );

    return {
      page: pageNum,
      limit: limitNum,
      skip: (pageNum - 1) * limitNum,
    };
  }

  /**
   * Creates standardized API response with pagination
   * @param data - Response data
   * @param pagination - Pagination metadata
   * @param message - Success message
   * @returns Standardized paginated response
   */
  protected createPaginatedResponse(
    data: any[], 
    pagination: any, 
    message: string = 'Data retrieved successfully'
  ) {
    return {
      success: true,
      message,
      data,
      count: data.length,
      pagination,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Validates enum values
   * @param value - Value to validate
   * @param allowedValues - Array of allowed values
   * @param fieldName - Name of the field being validated
   * @param res - Express response object
   * @returns True if valid, false if invalid
   */
  protected validateEnum(
    value: any, 
    allowedValues: string[], 
    fieldName: string, 
    res: Response
  ): boolean {
    if (!allowedValues.includes(value)) {
      res.status(400).json(this.createErrorResponse(
        `Invalid ${fieldName}. Must be one of: ${allowedValues.join(', ')}`,
        400,
        { field: fieldName, value, allowedValues }
      ));
      return false;
    }

    return true;
  }

  /**
   * Sanitizes string input
   * @param input - Input string
   * @returns Sanitized string
   */
  protected sanitizeString(input: string): string {
    return input.trim().replace(/[<>]/g, '');
  }

  /**
   * Validates email format
   * @param email - Email string
   * @param res - Express response object
   * @returns True if valid, false if invalid
   */
  protected validateEmail(email: string, res: Response): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json(this.createErrorResponse(
        'Invalid email format',
        400,
        { field: 'email', value: email }
      ));
      return false;
    }
    return true;
  }

  /**
   * Creates a standardized not found response
   * @param resource - Name of the resource
   * @param id - Resource ID
   * @returns Not found response
   */
  protected createNotFoundResponse(resource: string, id: string | number) {
    return this.createErrorResponse(
      `${resource} with ID ${id} not found`,
      404
    );
  }

  /**
   * Creates a standardized conflict response
   * @param message - Conflict message
   * @param details - Additional details
   * @returns Conflict response
   */
  protected createConflictResponse(message: string, details?: any) {
    return this.createErrorResponse(message, 409, details);
  }

  /**
   * Creates a standardized unauthorized response
   * @param message - Unauthorized message
   * @returns Unauthorized response
   */
  protected createUnauthorizedResponse(message: string = 'Unauthorized') {
    return this.createErrorResponse(message, 401);
  }

  /**
   * Creates a standardized forbidden response
   * @param message - Forbidden message
   * @returns Forbidden response
   */
  protected createForbiddenResponse(message: string = 'Forbidden') {
    return this.createErrorResponse(message, 403);
  }
}
