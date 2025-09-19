export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  statusCode: number;
  timestamp: string;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  message: string;
  data: T[];
  count: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  timestamp: string;
}

export interface ErrorResponse {
  success: false;
  message: string;
  statusCode: number;
  timestamp: string;
  details?: any;
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export interface BulkOperationResponse {
  success: boolean;
  message: string;
  data: {
    operationId: string;
    totalTasks: number;
    processedTasks: number;
    failedTasks: number;
    errors?: Array<{
      taskId: number;
      error: string;
    }>;
  };
  timestamp: string;
}

export interface HealthCheckResponse {
  success: boolean;
  message: string;
  data: {
    status: 'healthy' | 'unhealthy';
    timestamp: string;
    services: {
      database: 'healthy' | 'unhealthy';
      redis?: 'healthy' | 'unhealthy';
      external?: 'healthy' | 'unhealthy';
    };
    uptime: number;
    version: string;
  };
  timestamp: string;
}

export interface StatsResponse {
  success: boolean;
  message: string;
  data: {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    byPriority: {
      low: number;
      medium: number;
      high: number;
      urgent: number;
    };
    byStatus: {
      open: number;
      in_progress: number;
      complete: number;
    };
    byProject: Array<{
      projectId: number;
      projectName: string;
      count: number;
    }>;
    recentActivity: Array<{
      id: number;
      action: string;
      timestamp: string;
      details: any;
    }>;
  };
  timestamp: string;
}

export interface SearchResponse<T = any> {
  success: boolean;
  message: string;
  data: {
    results: T[];
    total: number;
    query: string;
    filters: Record<string, any>;
    suggestions?: string[];
  };
  timestamp: string;
}

export interface ExportResponse {
  success: boolean;
  message: string;
  data: {
    downloadUrl: string;
    expiresAt: string;
    format: 'csv' | 'json' | 'xlsx';
    recordCount: number;
  };
  timestamp: string;
}

export interface ImportResponse {
  success: boolean;
  message: string;
  data: {
    totalRecords: number;
    processedRecords: number;
    failedRecords: number;
    errors: Array<{
      row: number;
      field: string;
      error: string;
    }>;
  };
  timestamp: string;
}
