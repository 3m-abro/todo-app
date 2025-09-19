# Todo App API Documentation

## Overview

The Todo App API is a RESTful web service built with Node.js, Express, and TypeScript. It provides endpoints for user authentication, task management, and application monitoring.

**Base URL**: `https://api.todo-app.example.com`  
**Version**: 1.0.0  
**Content Type**: `application/json`

## Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the access token in the Authorization header:

```
Authorization: Bearer <access_token>
```

### Token Types

- **Access Token**: Short-lived token (15 minutes) for API requests
- **Refresh Token**: Long-lived token (7 days) for obtaining new access tokens

## Error Handling

All API responses follow a consistent format:

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error Type",
  "message": "Human-readable error message",
  "statusCode": 400,
  "timestamp": "2024-01-15T10:30:00.000Z",
  "details": [
    {
      "field": "email",
      "message": "Email is required"
    }
  ]
}
```

### HTTP Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Request successful |
| 201 | Created - Resource created successfully |
| 400 | Bad Request - Invalid input data |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - Access denied |
| 404 | Not Found - Resource not found |
| 409 | Conflict - Resource already exists |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error - Server error |

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **General API**: 100 requests per 15 minutes per IP
- **Authentication**: 5 requests per 15 minutes per IP
- **Headers**: Rate limit information is included in response headers

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642248600
```

## Endpoints

### Authentication

#### Register User
```http
POST /api/auth/register
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "email": "user@example.com",
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  }
}
```

**Validation Rules:**
- Email: Valid email format, max 254 characters
- Password: Min 8 characters, must contain uppercase, lowercase, number, and special character

#### Login User
```http
POST /api/auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "email": "user@example.com",
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  }
}
```

#### Refresh Token
```http
POST /api/auth/refresh
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Logout User
```http
POST /api/auth/logout
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

#### Get User Profile
```http
GET /api/auth/profile
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "id": 1,
    "email": "user@example.com",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### Tasks

#### Get All Tasks
```http
GET /api/tasks
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `completed` (boolean, optional): Filter by completion status
- `priority` (string, optional): Filter by priority (low, medium, high)
- `search` (string, optional): Search in title and description
- `page` (number, optional): Page number for pagination (default: 1)
- `limit` (number, optional): Items per page (default: 10)

**Example:**
```
GET /api/tasks?completed=false&priority=high&search=important&page=1&limit=20
```

**Response:**
```json
{
  "success": true,
  "message": "Tasks retrieved successfully",
  "data": [
    {
      "id": 1,
      "userId": 1,
      "title": "Important Task",
      "description": "This is an important task",
      "completed": false,
      "priority": "high",
      "dueDate": "2024-01-20T00:00:00.000Z",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "pages": 1
  }
}
```

#### Get Task by ID
```http
GET /api/tasks/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Path Parameters:**
- `id` (number): Task ID

**Response:**
```json
{
  "success": true,
  "message": "Task retrieved successfully",
  "data": {
    "id": 1,
    "userId": 1,
    "title": "Important Task",
    "description": "This is an important task",
    "completed": false,
    "priority": "high",
    "dueDate": "2024-01-20T00:00:00.000Z",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

#### Create Task
```http
POST /api/tasks
```

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "New Task",
  "description": "Task description (optional)",
  "priority": "medium",
  "dueDate": "2024-01-20T00:00:00.000Z"
}
```

**Validation Rules:**
- `title`: Required, 1-255 characters, alphanumeric and safe characters only
- `description`: Optional, max 1000 characters
- `priority`: Optional, must be "low", "medium", or "high" (default: "medium")
- `dueDate`: Optional, must be valid ISO 8601 date

**Response:**
```json
{
  "success": true,
  "message": "Task created successfully",
  "data": {
    "id": 2,
    "userId": 1,
    "title": "New Task",
    "description": "Task description",
    "completed": false,
    "priority": "medium",
    "dueDate": "2024-01-20T00:00:00.000Z",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

#### Update Task
```http
PUT /api/tasks/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Path Parameters:**
- `id` (number): Task ID

**Request Body:**
```json
{
  "title": "Updated Task Title",
  "description": "Updated description",
  "completed": true,
  "priority": "high",
  "dueDate": "2024-01-25T00:00:00.000Z"
}
```

**Note:** All fields are optional. Only provided fields will be updated.

**Response:**
```json
{
  "success": true,
  "message": "Task updated successfully",
  "data": {
    "id": 2,
    "userId": 1,
    "title": "Updated Task Title",
    "description": "Updated description",
    "completed": true,
    "priority": "high",
    "dueDate": "2024-01-25T00:00:00.000Z",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T11:00:00.000Z"
  }
}
```

#### Delete Task
```http
DELETE /api/tasks/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Path Parameters:**
- `id` (number): Task ID

**Response:**
```json
{
  "success": true,
  "message": "Task deleted successfully"
}
```

#### Get Task Statistics
```http
GET /api/tasks/stats
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Task statistics retrieved successfully",
  "data": {
    "total": 10,
    "completed": 6,
    "pending": 4,
    "overdue": 2,
    "byPriority": {
      "low": 3,
      "medium": 4,
      "high": 3
    },
    "completionRate": 60.0
  }
}
```

### Health Check

#### Application Health
```http
GET /api/health
```

**Response:**
```json
{
  "success": true,
  "message": "Application is healthy",
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "uptime": 3600,
    "version": "1.0.0",
    "environment": "production",
    "services": {
      "database": "healthy",
      "redis": "healthy",
      "external": "healthy"
    }
  }
}
```

## Data Models

### User
```typescript
interface User {
  id: number;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Task
```typescript
interface Task {
  id: number;
  userId: number;
  title: string;
  description?: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}
```

### Task Statistics
```typescript
interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  byPriority: {
    low: number;
    medium: number;
    high: number;
  };
  completionRate: number;
}
```

## SDK Examples

### JavaScript/TypeScript
```typescript
class TodoAppAPI {
  private baseURL: string;
  private accessToken: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  async login(email: string, password: string) {
    const response = await fetch(`${this.baseURL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    this.accessToken = data.data.accessToken;
    return data;
  }

  async getTasks(filters?: TaskFilters) {
    const params = new URLSearchParams();
    if (filters?.completed !== undefined) params.append('completed', filters.completed.toString());
    if (filters?.priority) params.append('priority', filters.priority);
    if (filters?.search) params.append('search', filters.search);

    const response = await fetch(`${this.baseURL}/api/tasks?${params}`, {
      headers: { 'Authorization': `Bearer ${this.accessToken}` }
    });
    
    return response.json();
  }

  async createTask(task: CreateTaskRequest) {
    const response = await fetch(`${this.baseURL}/api/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.accessToken}`
      },
      body: JSON.stringify(task)
    });
    
    return response.json();
  }
}
```

### Python
```python
import requests
from typing import Optional, Dict, Any

class TodoAppAPI:
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.access_token = None

    def login(self, email: str, password: str) -> Dict[str, Any]:
        response = requests.post(
            f"{self.base_url}/api/auth/login",
            json={"email": email, "password": password}
        )
        data = response.json()
        self.access_token = data["data"]["accessToken"]
        return data

    def get_tasks(self, filters: Optional[Dict] = None) -> Dict[str, Any]:
        headers = {"Authorization": f"Bearer {self.access_token}"}
        params = filters or {}
        
        response = requests.get(
            f"{self.base_url}/api/tasks",
            headers=headers,
            params=params
        )
        return response.json()

    def create_task(self, task: Dict[str, Any]) -> Dict[str, Any]:
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.access_token}"
        }
        
        response = requests.post(
            f"{self.base_url}/api/tasks",
            headers=headers,
            json=task
        )
        return response.json()
```

### cURL Examples

#### Register User
```bash
curl -X POST https://api.todo-app.example.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123!"
  }'
```

#### Login User
```bash
curl -X POST https://api.todo-app.example.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123!"
  }'
```

#### Get Tasks
```bash
curl -X GET https://api.todo-app.example.com/api/tasks \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### Create Task
```bash
curl -X POST https://api.todo-app.example.com/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "title": "New Task",
    "description": "Task description",
    "priority": "high",
    "dueDate": "2024-01-20T00:00:00.000Z"
  }'
```

## Webhooks

The API supports webhooks for real-time notifications:

### Webhook Events
- `task.created` - New task created
- `task.updated` - Task updated
- `task.deleted` - Task deleted
- `task.completed` - Task marked as completed
- `user.registered` - New user registered

### Webhook Payload
```json
{
  "event": "task.created",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "data": {
    "id": 1,
    "userId": 1,
    "title": "New Task",
    "description": "Task description",
    "completed": false,
    "priority": "medium",
    "dueDate": "2024-01-20T00:00:00.000Z",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

## Changelog

### Version 1.0.0 (2024-01-15)
- Initial API release
- User authentication endpoints
- Task management endpoints
- Health check endpoint
- Rate limiting implementation
- Input validation and sanitization
- Comprehensive error handling

## Support

For API support and questions:
- **Documentation**: This API documentation
- **Issues**: Create a GitHub issue
- **Email**: api-support@todo-app.com
- **Status Page**: https://status.todo-app.com

