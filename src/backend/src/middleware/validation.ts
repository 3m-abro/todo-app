import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

// Enhanced validation schemas with security considerations
const authSchema = Joi.object({
  email: Joi.string()
    .email()
    .max(254) // RFC 5321 limit
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'string.max': 'Email address is too long',
      'any.required': 'Email is required',
    }),
  password: Joi.string()
    .min(8)
    .max(128) // Reasonable upper limit
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.max': 'Password is too long',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'any.required': 'Password is required',
    }),
});

// Registration schema that includes name field
const registerSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()]+$/)
    .required()
    .messages({
      'string.min': 'Name cannot be empty',
      'string.max': 'Name cannot exceed 100 characters',
      'string.pattern.base': 'Name contains invalid characters',
      'any.required': 'Name is required',
    }),
  email: Joi.string()
    .email()
    .max(254) // RFC 5321 limit
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'string.max': 'Email address is too long',
      'any.required': 'Email is required',
    }),
  password: Joi.string()
    .min(8)
    .max(128) // Reasonable upper limit
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.max': 'Password is too long',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'any.required': 'Password is required',
    }),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string()
    .required()
    .messages({
      'any.required': 'Current password is required',
    }),
  newPassword: Joi.string()
    .min(8)
    .max(128) // Reasonable upper limit
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.max': 'Password is too long',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'any.required': 'New password is required',
    }),
  confirmPassword: Joi.string()
    .valid(Joi.ref('newPassword'))
    .required()
    .messages({
      'any.only': 'Passwords do not match',
      'any.required': 'Password confirmation is required',
    }),
});

const createTaskSchema = Joi.object({
  title: Joi.string()
    .min(1)
    .max(255)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()]+$/) // Only allow safe characters
    .required()
    .messages({
      'string.min': 'Title cannot be empty',
      'string.max': 'Title cannot exceed 255 characters',
      'string.pattern.base': 'Title contains invalid characters',
      'any.required': 'Title is required',
    }),
  description: Joi.string()
    .max(1000)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()@#$%&*+=<>:"'[\]\\/]*$/) // Allow more characters for description
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description cannot exceed 1000 characters',
      'string.pattern.base': 'Description contains invalid characters',
    }),
  priority: Joi.string()
    .valid('low', 'medium', 'high')
    .optional()
    .default('medium')
    .messages({
      'any.only': 'Priority must be low, medium, or high',
    }),
  dueDate: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'Due date must be a valid ISO 8601 date',
    }),
  projectId: Joi.number()
    .integer()
    .positive()
    .optional()
    .allow(null)
    .messages({
      'number.base': 'Project ID must be a number',
      'number.integer': 'Project ID must be an integer',
      'number.positive': 'Project ID must be positive',
    }),
});

const updateTaskSchema = Joi.object({
  title: Joi.string()
    .min(1)
    .max(255)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()]+$/)
    .optional()
    .messages({
      'string.min': 'Title cannot be empty',
      'string.max': 'Title cannot exceed 255 characters',
      'string.pattern.base': 'Title contains invalid characters',
    }),
  description: Joi.string()
    .max(1000)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()@#$%&*+=<>:"'[\]\\/]*$/)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description cannot exceed 1000 characters',
      'string.pattern.base': 'Description contains invalid characters',
    }),
  completed: Joi.boolean()
    .optional()
    .messages({
      'boolean.base': 'Completed must be a boolean value',
    }),
  priority: Joi.string()
    .valid('low', 'medium', 'high')
    .optional()
    .messages({
      'any.only': 'Priority must be low, medium, or high',
    }),
  dueDate: Joi.string()
    .isoDate()
    .optional()
    .allow(null)
    .messages({
      'string.isoDate': 'Due date must be a valid ISO 8601 date',
    }),
  status: Joi.string()
    .valid('open', 'in_progress', 'complete')
    .optional()
    .messages({
      'any.only': 'Status must be open, in_progress, or complete',
    }),
  projectId: Joi.number()
    .integer()
    .positive()
    .optional()
    .allow(null)
    .messages({
      'number.base': 'Project ID must be a number',
      'number.integer': 'Project ID must be an integer',
      'number.positive': 'Project ID must be positive',
    }),
  tags: Joi.array()
    .items(Joi.string().min(1).max(50))
    .optional()
    .messages({
      'array.base': 'Tags must be an array',
      'string.min': 'Tag name cannot be empty',
      'string.max': 'Tag name cannot exceed 50 characters',
    }),
  subtasks: Joi.array()
    .items(Joi.string().min(1).max(255))
    .optional()
    .messages({
      'array.base': 'Subtasks must be an array',
      'string.min': 'Subtask title cannot be empty',
      'string.max': 'Subtask title cannot exceed 255 characters',
    }),
  timeSpent: Joi.number()
    .integer()
    .min(0)
    .optional()
    .messages({
      'number.base': 'Time spent must be a number',
      'number.integer': 'Time spent must be an integer',
      'number.min': 'Time spent cannot be negative',
    }),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

// Project validation schemas
const createProjectSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()]+$/)
    .required()
    .messages({
      'string.min': 'Project name cannot be empty',
      'string.max': 'Project name cannot exceed 100 characters',
      'string.pattern.base': 'Project name contains invalid characters',
      'any.required': 'Project name is required',
    }),
  description: Joi.string()
    .max(500)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()@#$%&*+=<>:"'[\]\\/]*$/)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description cannot exceed 500 characters',
      'string.pattern.base': 'Description contains invalid characters',
    }),
  color: Joi.string()
    .pattern(/^#[0-9A-Fa-f]{6}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Color must be a valid hex color code',
    }),
});

const updateProjectSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()]+$/)
    .optional()
    .messages({
      'string.min': 'Project name cannot be empty',
      'string.max': 'Project name cannot exceed 100 characters',
      'string.pattern.base': 'Project name contains invalid characters',
    }),
  description: Joi.string()
    .max(500)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()@#$%&*+=<>:"'[\]\\/]*$/)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description cannot exceed 500 characters',
      'string.pattern.base': 'Description contains invalid characters',
    }),
  color: Joi.string()
    .pattern(/^#[0-9A-Fa-f]{6}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Color must be a valid hex color code',
    }),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

// Task Template validation schemas
const createTaskTemplateSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()]+$/)
    .required()
    .messages({
      'string.min': 'Template name cannot be empty',
      'string.max': 'Template name cannot exceed 100 characters',
      'string.pattern.base': 'Template name contains invalid characters',
      'any.required': 'Template name is required',
    }),
  description: Joi.string()
    .max(500)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()@#$%&*+=<>:"'[\]\\/]*$/)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description cannot exceed 500 characters',
      'string.pattern.base': 'Description contains invalid characters',
    }),
  title: Joi.string()
    .min(1)
    .max(255)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()]+$/)
    .required()
    .messages({
      'string.min': 'Task title cannot be empty',
      'string.max': 'Task title cannot exceed 255 characters',
      'string.pattern.base': 'Task title contains invalid characters',
      'any.required': 'Task title is required',
    }),
  priority: Joi.string()
    .valid('low', 'medium', 'high')
    .optional()
    .default('medium')
    .messages({
      'any.only': 'Priority must be low, medium, or high',
    }),
  tags: Joi.array()
    .items(Joi.string().min(1).max(50))
    .optional()
    .default([])
    .messages({
      'array.base': 'Tags must be an array',
      'string.min': 'Tag name cannot be empty',
      'string.max': 'Tag name cannot exceed 50 characters',
    }),
  subtasks: Joi.array()
    .items(Joi.string().min(1).max(255))
    .optional()
    .default([])
    .messages({
      'array.base': 'Subtasks must be an array',
      'string.min': 'Subtask title cannot be empty',
      'string.max': 'Subtask title cannot exceed 255 characters',
    }),
});

const updateTaskTemplateSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()]+$/)
    .optional()
    .messages({
      'string.min': 'Template name cannot be empty',
      'string.max': 'Template name cannot exceed 100 characters',
      'string.pattern.base': 'Template name contains invalid characters',
    }),
  description: Joi.string()
    .max(500)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()@#$%&*+=<>:"'[\]\\/]*$/)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description cannot exceed 500 characters',
      'string.pattern.base': 'Description contains invalid characters',
    }),
  title: Joi.string()
    .min(1)
    .max(255)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()]+$/)
    .optional()
    .messages({
      'string.min': 'Task title cannot be empty',
      'string.max': 'Task title cannot exceed 255 characters',
      'string.pattern.base': 'Task title contains invalid characters',
    }),
  priority: Joi.string()
    .valid('low', 'medium', 'high')
    .optional()
    .messages({
      'any.only': 'Priority must be low, medium, or high',
    }),
  tags: Joi.array()
    .items(Joi.string().min(1).max(50))
    .optional()
    .messages({
      'array.base': 'Tags must be an array',
      'string.min': 'Tag name cannot be empty',
      'string.max': 'Tag name cannot exceed 50 characters',
    }),
  subtasks: Joi.array()
    .items(Joi.string().min(1).max(255))
    .optional()
    .messages({
      'array.base': 'Subtasks must be an array',
      'string.min': 'Subtask title cannot be empty',
      'string.max': 'Subtask title cannot exceed 255 characters',
    }),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

// Enhanced validation middleware with security features
export const validateRequest = (schema: Joi.ObjectSchema, source: 'body' | 'query' = 'body') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const dataToValidate = source === 'query' ? req.query : req.body;
    const { error, value } = schema.validate(dataToValidate, { 
      abortEarly: false,
      stripUnknown: true,
      allowUnknown: false, // Reject unknown fields
    });
    
    if (error) {
      const errorDetails = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value,
      }));

      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid input data',
        statusCode: 400,
        timestamp: new Date().toISOString(),
        details: errorDetails,
      });
    }

    if (source === 'query') {
      req.query = value;
    } else {
      req.body = value;
    }
    return next();
  };
};

// Additional validation for specific data types
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email) && email.length <= 254;
};

export const validatePassword = (password: string): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  if (password.length > 128) {
    errors.push('Password is too long');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  if (!/[@$!%*?&]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
};

// User profile validation schema
const updateUserSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z0-9\s\-_.,!?()]+$/)
    .optional()
    .messages({
      'string.min': 'Name cannot be empty',
      'string.max': 'Name cannot exceed 100 characters',
      'string.pattern.base': 'Name contains invalid characters',
    }),
  email: Joi.string()
    .email()
    .max(254)
    .optional()
    .messages({
      'string.email': 'Please provide a valid email address',
      'string.max': 'Email address is too long',
    }),
  theme: Joi.string()
    .valid('light', 'dark', 'system')
    .optional()
    .messages({
      'any.only': 'Theme must be light, dark, or system',
    }),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

// Export validation schemas
export {
  authSchema,
  registerSchema,
  changePasswordSchema,
  createTaskSchema,
  updateTaskSchema,
  createProjectSchema,
  updateProjectSchema,
  createTaskTemplateSchema,
  updateTaskTemplateSchema,
  updateUserSchema,
};