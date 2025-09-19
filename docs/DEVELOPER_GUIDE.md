# Todo App Developer Guide

This guide is for developers who want to contribute to, extend, or understand the Todo App codebase.

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Development Setup](#development-setup)
4. [Code Structure](#code-structure)
5. [API Development](#api-development)
6. [Frontend Development](#frontend-development)
7. [Database Development](#database-development)
8. [Testing](#testing)
9. [Code Quality](#code-quality)
10. [Contributing](#contributing)

## Project Overview

### Technology Stack

#### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **ORM**: Prisma
- **Database**: PostgreSQL (production), SQLite (development)
- **Cache**: Redis
- **Authentication**: JWT
- **Validation**: Joi
- **Testing**: Jest, Supertest

#### Frontend
- **Framework**: React 18
- **Language**: TypeScript
- **Build Tool**: Vite
- **Styling**: Styled Components
- **State Management**: React Query
- **Routing**: React Router v6
- **Forms**: React Hook Form
- **Testing**: Vitest, React Testing Library

#### Infrastructure
- **Containerization**: Docker
- **Orchestration**: Kubernetes
- **Cloud**: AWS, GCP, Azure
- **CI/CD**: GitHub Actions
- **Monitoring**: Prometheus, Grafana
- **Infrastructure as Code**: Terraform

### Project Goals

- **Scalability**: Handle thousands of concurrent users
- **Performance**: Sub-200ms API response times
- **Security**: Enterprise-grade security measures
- **Maintainability**: Clean, well-documented code
- **Testability**: Comprehensive test coverage
- **Accessibility**: WCAG 2.1 AA compliance

## Architecture

### System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (React)       │◄──►│   (Express)     │◄──►│   (PostgreSQL)  │
│   Port: 3000    │    │   Port: 3001    │    │   Port: 5432    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   CDN           │    │   Load Balancer │    │   Redis Cache   │
│   (CloudFront)  │    │   (ALB)         │    │   Port: 6379    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Component Architecture

#### Backend Components
```
src/backend/
├── config/          # Configuration management
├── controllers/     # Request handlers
├── middleware/      # Express middleware
├── models/          # Database models (Prisma)
├── routes/          # API route definitions
├── services/        # Business logic
├── types/           # TypeScript type definitions
└── utils/           # Utility functions
```

#### Frontend Components
```
src/frontend/
├── components/      # React components
│   ├── ui/         # Reusable UI components
│   └── ...         # Feature-specific components
├── hooks/          # Custom React hooks
├── pages/          # Page components
├── services/       # API services
├── styles/         # Global styles and themes
├── types/          # TypeScript type definitions
└── utils/          # Utility functions
```

### Data Flow

#### Request Flow
1. **Client** sends HTTP request
2. **Load Balancer** routes request
3. **Backend** processes request
4. **Database** stores/retrieves data
5. **Response** sent back to client

#### Authentication Flow
1. **User** submits credentials
2. **Backend** validates credentials
3. **JWT tokens** generated and returned
4. **Client** stores tokens
5. **Subsequent requests** include JWT token

## Development Setup

### Prerequisites

#### Required Software
```bash
# Node.js and npm
node --version  # v18.0.0+
npm --version   # v9.0.0+

# Git
git --version   # v2.30.0+

# Docker (optional)
docker --version
docker-compose --version
```

#### Recommended Software
```bash
# VS Code with extensions
code --version

# Database client
psql --version  # PostgreSQL client

# Redis client
redis-cli --version
```

### Local Development

#### 1. Clone Repository
```bash
git clone https://github.com/your-org/todo-app.git
cd todo-app
```

#### 2. Install Dependencies
```bash
# Install root dependencies
npm install

# Install backend dependencies
cd src/backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

#### 3. Environment Setup
```bash
# Backend environment
cp src/backend/.env.example src/backend/.env
# Edit src/backend/.env with your configuration

# Frontend environment
cp src/frontend/.env.example src/frontend/.env
# Edit src/frontend/.env with your configuration
```

#### 4. Database Setup
```bash
# Start PostgreSQL (using Docker)
docker run --name todo-postgres \
  -e POSTGRES_DB=todoapp \
  -e POSTGRES_USER=todoapp \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  -d postgres:15

# Run database migrations
cd src/backend
npx prisma migrate dev
npx prisma generate
```

#### 5. Start Development Servers
```bash
# Terminal 1: Backend
cd src/backend
npm run dev

# Terminal 2: Frontend
cd src/frontend
npm run dev
```

### Docker Development

#### 1. Start All Services
```bash
# Start all services with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

#### 2. Development with Docker
```bash
# Run commands in containers
docker-compose exec backend npm run test
docker-compose exec frontend npm run build

# Access database
docker-compose exec postgres psql -U todoapp -d todoapp
```

## Code Structure

### Backend Structure

#### Controllers
```typescript
// src/backend/src/controllers/authController.ts
export class AuthController {
  static async register(req: Request, res: Response) {
    try {
      const result = await AuthService.register(req.body);
      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}
```

#### Services
```typescript
// src/backend/src/services/authService.ts
export class AuthService {
  static async register(data: AuthRequest): Promise<AuthResponse> {
    // Business logic implementation
    const hashedPassword = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash: hashedPassword
      }
    });
    
    return {
      accessToken: generateAccessToken(user.id),
      refreshToken: generateRefreshToken(user.id),
      user: { id: user.id, email: user.email }
    };
  }
}
```

#### Middleware
```typescript
// src/backend/src/middleware/auth.ts
export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};
```

### Frontend Structure

#### Components
```typescript
// src/frontend/src/components/TaskItem.tsx
interface TaskItemProps {
  task: Task;
  onToggle: (id: number) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: number) => void;
}

export const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onEdit, onDelete }) => {
  return (
    <TaskCard>
      <Checkbox checked={task.completed} onChange={() => onToggle(task.id)} />
      <TaskContent>
        <TaskTitle completed={task.completed}>{task.title}</TaskTitle>
        <TaskDescription>{task.description}</TaskDescription>
      </TaskContent>
      <TaskActions>
        <Button onClick={() => onEdit(task)}>Edit</Button>
        <Button onClick={() => onDelete(task.id)}>Delete</Button>
      </TaskActions>
    </TaskCard>
  );
};
```

#### Hooks
```typescript
// src/frontend/src/hooks/useTasks.ts
export const useTasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createTask = async (taskData: CreateTaskRequest) => {
    try {
      setLoading(true);
      const newTask = await apiService.createTask(taskData);
      setTasks(prev => [newTask, ...prev]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return { tasks, loading, error, createTask };
};
```

#### Services
```typescript
// src/frontend/src/services/api.ts
class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: process.env.VITE_API_URL,
      timeout: 10000
    });

    this.setupInterceptors();
  }

  async getTasks(filters?: TaskFilters): Promise<Task[]> {
    const response = await this.api.get('/api/tasks', { params: filters });
    return response.data.data;
  }
}
```

## API Development

### Adding New Endpoints

#### 1. Define Route
```typescript
// src/backend/src/routes/taskRoutes.ts
router.get('/tasks/stats', authenticateToken, TaskController.getStats);
```

#### 2. Implement Controller
```typescript
// src/backend/src/controllers/taskController.ts
export class TaskController {
  static async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await TaskService.getStats(req.user.id);
      res.json({
        success: true,
        message: 'Task statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }
}
```

#### 3. Implement Service
```typescript
// src/backend/src/services/taskService.ts
export class TaskService {
  static async getStats(userId: number): Promise<TaskStats> {
    const [total, completed, pending, overdue] = await Promise.all([
      prisma.task.count({ where: { userId } }),
      prisma.task.count({ where: { userId, completed: true } }),
      prisma.task.count({ where: { userId, completed: false } }),
      prisma.task.count({ 
        where: { 
          userId, 
          completed: false,
          dueDate: { lt: new Date() }
        }
      })
    ]);

    return { total, completed, pending, overdue };
  }
}
```

#### 4. Add Validation
```typescript
// src/backend/src/middleware/validation.ts
const getStatsSchema = Joi.object({
  // Add any query parameters validation
});

export const validateGetStats = validateRequest(getStatsSchema);
```

### API Testing

#### Unit Tests
```typescript
// src/backend/src/tests/taskController.test.ts
describe('TaskController', () => {
  describe('getStats', () => {
    it('should return task statistics', async () => {
      const mockStats = { total: 10, completed: 6, pending: 4, overdue: 2 };
      jest.spyOn(TaskService, 'getStats').mockResolvedValue(mockStats);

      const response = await request(app)
        .get('/api/tasks/stats')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.data).toEqual(mockStats);
    });
  });
});
```

#### Integration Tests
```typescript
// src/backend/src/tests/integration/task.test.ts
describe('Task API Integration', () => {
  it('should create and retrieve tasks', async () => {
    // Create task
    const createResponse = await request(app)
      .post('/api/tasks')
      .set('Authorization', 'Bearer valid-token')
      .send({ title: 'Test Task' })
      .expect(201);

    // Retrieve tasks
    const getResponse = await request(app)
      .get('/api/tasks')
      .set('Authorization', 'Bearer valid-token')
      .expect(200);

    expect(getResponse.body.data).toHaveLength(1);
  });
});
```

## Frontend Development

### Component Development

#### Creating New Components
```typescript
// src/frontend/src/components/TaskForm.tsx
interface TaskFormProps {
  onSubmit: (task: CreateTaskRequest) => void;
  initialData?: Partial<CreateTaskRequest>;
}

export const TaskForm: React.FC<TaskFormProps> = ({ onSubmit, initialData }) => {
  const { register, handleSubmit, formState: { errors } } = useForm<CreateTaskRequest>({
    defaultValues: initialData
  });

  return (
    <Form onSubmit={handleSubmit(onSubmit)}>
      <Input
        {...register('title', { required: 'Title is required' })}
        placeholder="Enter task title"
        error={errors.title?.message}
      />
      <Textarea
        {...register('description')}
        placeholder="Enter task description"
      />
      <Select {...register('priority')}>
        <option value="low">Low Priority</option>
        <option value="medium">Medium Priority</option>
        <option value="high">High Priority</option>
      </Select>
      <Button type="submit">Create Task</Button>
    </Form>
  );
};
```

#### Styled Components
```typescript
// src/frontend/src/components/TaskForm.styles.ts
export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  background: ${({ theme }) => theme.colors.background};
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
`;

export const Input = styled.input<{ error?: string }>`
  padding: 0.75rem;
  border: 1px solid ${({ error, theme }) => error ? theme.colors.error : theme.colors.border};
  border-radius: 4px;
  font-size: 1rem;
  
  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.primary};
  }
`;
```

### State Management

#### React Query Setup
```typescript
// src/frontend/src/hooks/useTasks.ts
export const useTasks = (filters?: TaskFilters) => {
  return useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => apiService.getTasks(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });
};

export const useCreateTask = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: apiService.createTask,
    onSuccess: () => {
      queryClient.invalidateQueries(['tasks']);
    },
  });
};
```

#### Custom Hooks
```typescript
// src/frontend/src/hooks/useAuth.ts
export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = localStorage.getItem('accessToken');
        if (token) {
          const userData = await apiService.getProfile();
          setUser(userData);
        }
      } catch (error) {
        localStorage.removeItem('accessToken');
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await apiService.login(email, password);
    localStorage.setItem('accessToken', response.accessToken);
    setUser(response.user);
  };

  return { user, loading, login };
};
```

## Database Development

### Prisma Schema

#### Defining Models
```prisma
// src/backend/prisma/schema.prisma
model User {
  id           Int      @id @default(autoincrement())
  email        String   @unique
  passwordHash String
  tasks        Task[]
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@map("users")
}

model Task {
  id          Int      @id @default(autoincrement())
  userId      Int
  title       String
  description String?
  completed   Boolean  @default(false)
  priority    Priority @default(MEDIUM)
  dueDate     DateTime?
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("tasks")
}

enum Priority {
  LOW
  MEDIUM
  HIGH
}
```

#### Database Operations
```typescript
// src/backend/src/services/taskService.ts
export class TaskService {
  static async createTask(userId: number, data: CreateTaskRequest): Promise<Task> {
    return prisma.task.create({
      data: {
        userId,
        title: data.title,
        description: data.description,
        priority: data.priority || 'MEDIUM',
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      },
    });
  }

  static async getTasks(userId: number, filters?: TaskFilters): Promise<Task[]> {
    const where: any = { userId };

    if (filters?.completed !== undefined) {
      where.completed = filters.completed;
    }

    if (filters?.priority) {
      where.priority = filters.priority;
    }

    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    return prisma.task.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: filters?.limit || 10,
      skip: filters?.offset || 0,
    });
  }
}
```

### Migrations

#### Creating Migrations
```bash
# Create new migration
npx prisma migrate dev --name add_task_priority

# Apply migrations
npx prisma migrate deploy

# Reset database
npx prisma migrate reset
```

#### Migration Files
```sql
-- src/backend/prisma/migrations/20240115000000_add_task_priority/migration.sql
-- AlterTable
ALTER TABLE "tasks" ADD COLUMN "priority" "Priority" NOT NULL DEFAULT 'MEDIUM';
```

## Testing

### Backend Testing

#### Unit Tests
```typescript
// src/backend/src/tests/services/authService.test.ts
describe('AuthService', () => {
  describe('register', () => {
    it('should register a new user', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'Password123!'
      };

      const result = await AuthService.register(userData);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user.email).toBe(userData.email);
    });

    it('should throw error for existing user', async () => {
      const userData = {
        email: 'existing@example.com',
        password: 'Password123!'
      };

      await expect(AuthService.register(userData)).rejects.toThrow('User already exists');
    });
  });
});
```

#### Integration Tests
```typescript
// src/backend/src/tests/integration/auth.test.ts
describe('Auth API Integration', () => {
  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  it('should register and login user', async () => {
    // Register user
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'Password123!'
      })
      .expect(201);

    // Login user
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: 'Password123!'
      })
      .expect(200);

    expect(loginResponse.body.data).toHaveProperty('accessToken');
  });
});
```

### Frontend Testing

#### Component Tests
```typescript
// src/frontend/src/components/TaskItem.test.tsx
describe('TaskItem', () => {
  it('renders task information', () => {
    const task = {
      id: 1,
      title: 'Test Task',
      description: 'Test Description',
      completed: false,
      priority: 'medium'
    };

    render(<TaskItem task={task} onToggle={jest.fn()} onEdit={jest.fn()} onDelete={jest.fn()} />);

    expect(screen.getByText('Test Task')).toBeInTheDocument();
    expect(screen.getByText('Test Description')).toBeInTheDocument();
  });

  it('calls onToggle when checkbox is clicked', () => {
    const onToggle = jest.fn();
    const task = { id: 1, title: 'Test Task', completed: false };

    render(<TaskItem task={task} onToggle={onToggle} onEdit={jest.fn()} onDelete={jest.fn()} />);

    fireEvent.click(screen.getByRole('checkbox'));
    expect(onToggle).toHaveBeenCalledWith(1);
  });
});
```

#### Hook Tests
```typescript
// src/frontend/src/hooks/useTasks.test.ts
describe('useTasks', () => {
  it('fetches tasks successfully', async () => {
    const mockTasks = [
      { id: 1, title: 'Task 1', completed: false },
      { id: 2, title: 'Task 2', completed: true }
    ];

    jest.spyOn(apiService, 'getTasks').mockResolvedValue(mockTasks);

    const { result } = renderHook(() => useTasks(), {
      wrapper: QueryClientProvider
    });

    await waitFor(() => {
      expect(result.current.data).toEqual(mockTasks);
    });
  });
});
```

### E2E Testing

#### Playwright Tests
```typescript
// tests/e2e/todo-app.spec.ts
test('should create and complete a task', async ({ page }) => {
  await page.goto('http://localhost:3000');
  
  // Login
  await page.click('text=Sign in');
  await page.fill('input[type="email"]', 'test@example.com');
  await page.fill('input[type="password"]', 'Password123!');
  await page.click('button[type="submit"]');

  // Create task
  await page.click('text=Add Task');
  await page.fill('input[placeholder*="title"]', 'E2E Test Task');
  await page.click('button[type="submit"]');

  // Complete task
  await page.click('input[type="checkbox"]');
  await expect(page.locator('text=E2E Test Task')).toHaveCSS('text-decoration', 'line-through');
});
```

## Code Quality

### Linting and Formatting

#### ESLint Configuration
```json
// .eslintrc.json
{
  "extends": [
    "@typescript-eslint/recommended",
    "prettier"
  ],
  "rules": {
    "@typescript-eslint/no-unused-vars": "error",
    "@typescript-eslint/explicit-function-return-type": "warn",
    "prefer-const": "error",
    "no-var": "error"
  }
}
```

#### Prettier Configuration
```json
// .prettierrc
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 80,
  "tabWidth": 2
}
```

### Type Safety

#### TypeScript Configuration
```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

#### Type Definitions
```typescript
// src/types/index.ts
export interface User {
  id: number;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Task {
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

export interface CreateTaskRequest {
  title: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high';
  dueDate?: string;
}
```

### Performance Optimization

#### Backend Optimization
```typescript
// Database query optimization
export class TaskService {
  static async getTasksWithUser(userId: number): Promise<TaskWithUser[]> {
    return prisma.task.findMany({
      where: { userId },
      include: {
        user: {
          select: { id: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }
}

// Caching
export class TaskService {
  static async getTasks(userId: number): Promise<Task[]> {
    const cacheKey = `tasks:${userId}`;
    const cached = await redis.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    const tasks = await prisma.task.findMany({ where: { userId } });
    await redis.setex(cacheKey, 300, JSON.stringify(tasks)); // 5 minutes
    
    return tasks;
  }
}
```

#### Frontend Optimization
```typescript
// Memoization
export const TaskItem = React.memo<TaskItemProps>(({ task, onToggle, onEdit, onDelete }) => {
  const handleToggle = useCallback(() => {
    onToggle(task.id);
  }, [onToggle, task.id]);

  return (
    <TaskCard>
      <Checkbox checked={task.completed} onChange={handleToggle} />
      {/* ... */}
    </TaskCard>
  );
});

// Virtual scrolling for large lists
export const TaskList = ({ tasks }: { tasks: Task[] }) => {
  return (
    <FixedSizeList
      height={600}
      itemCount={tasks.length}
      itemSize={80}
      itemData={tasks}
    >
      {TaskItem}
    </FixedSizeList>
  );
};
```

## Contributing

### Development Workflow

#### 1. Fork and Clone
```bash
# Fork the repository on GitHub
git clone https://github.com/your-username/todo-app.git
cd todo-app
```

#### 2. Create Feature Branch
```bash
git checkout -b feature/your-feature-name
```

#### 3. Make Changes
```bash
# Make your changes
# Write tests
# Update documentation
```

#### 4. Test Changes
```bash
# Run all tests
npm run test:all

# Run specific tests
npm run test:unit
npm run test:integration
npm run test:e2e
```

#### 5. Commit Changes
```bash
git add .
git commit -m "feat: add new feature"
```

#### 6. Push and Create PR
```bash
git push origin feature/your-feature-name
# Create pull request on GitHub
```

### Code Review Process

#### Pull Request Checklist
- [ ] Code follows style guidelines
- [ ] Tests pass and coverage is maintained
- [ ] Documentation is updated
- [ ] No breaking changes (or properly documented)
- [ ] Security considerations addressed
- [ ] Performance impact assessed

#### Review Guidelines
- **Functionality**: Does the code work as intended?
- **Readability**: Is the code easy to understand?
- **Maintainability**: Will this code be easy to maintain?
- **Performance**: Are there any performance implications?
- **Security**: Are there any security concerns?
- **Testing**: Is the code properly tested?

### Coding Standards

#### Naming Conventions
```typescript
// Variables and functions: camelCase
const userName = 'john';
const getUserById = (id: number) => {};

// Classes: PascalCase
class UserService {}

// Constants: UPPER_SNAKE_CASE
const MAX_RETRY_ATTEMPTS = 3;

// Files: kebab-case
// user-service.ts
// task-controller.ts
```

#### Documentation
```typescript
/**
 * Creates a new task for the specified user
 * @param userId - The ID of the user creating the task
 * @param taskData - The task data including title, description, etc.
 * @returns Promise<Task> - The created task
 * @throws {Error} When user is not found or validation fails
 */
export async function createTask(userId: number, taskData: CreateTaskRequest): Promise<Task> {
  // Implementation
}
```

#### Error Handling
```typescript
// Use specific error types
export class TaskNotFoundError extends Error {
  constructor(taskId: number) {
    super(`Task with ID ${taskId} not found`);
    this.name = 'TaskNotFoundError';
  }
}

// Handle errors appropriately
try {
  const task = await TaskService.getTaskById(taskId);
  return task;
} catch (error) {
  if (error instanceof TaskNotFoundError) {
    throw new NotFoundError('Task not found');
  }
  throw new InternalServerError('Failed to retrieve task');
}
```

---

**Happy coding! 🚀 For questions or support, please reach out to the development team.**

