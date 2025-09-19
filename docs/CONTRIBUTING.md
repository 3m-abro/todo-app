# Contributing to Todo App

Thank you for your interest in contributing to Todo App! This document provides guidelines and information for contributors.

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [Getting Started](#getting-started)
3. [Development Process](#development-process)
4. [Coding Standards](#coding-standards)
5. [Testing Guidelines](#testing-guidelines)
6. [Documentation](#documentation)
7. [Pull Request Process](#pull-request-process)
8. [Issue Reporting](#issue-reporting)
9. [Community Guidelines](#community-guidelines)
10. [Release Process](#release-process)

## Code of Conduct

### Our Pledge

We are committed to providing a welcoming and inclusive environment for all contributors. By participating in this project, you agree to:

- Be respectful and inclusive
- Accept constructive criticism gracefully
- Focus on what's best for the community
- Show empathy towards other community members

### Unacceptable Behavior

The following behaviors are considered unacceptable:

- Harassment, discrimination, or offensive comments
- Personal attacks or trolling
- Public or private harassment
- Publishing private information without permission
- Any conduct that could reasonably be considered inappropriate

### Enforcement

Project maintainers will enforce the Code of Conduct and may take appropriate action, including:

- Warning the person
- Temporary or permanent ban from the project
- Reporting to appropriate authorities

## Getting Started

### Prerequisites

Before contributing, ensure you have:

- **Node.js**: 18.x or higher
- **npm**: 9.x or higher
- **Git**: 2.30.0 or higher
- **Docker**: 20.x or higher (optional)
- **VS Code**: With recommended extensions (optional)

### Development Environment Setup

#### 1. Fork and Clone
```bash
# Fork the repository on GitHub
git clone https://github.com/your-username/todo-app.git
cd todo-app

# Add upstream remote
git remote add upstream https://github.com/original-org/todo-app.git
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

#### 3. Environment Configuration
```bash
# Copy environment files
cp src/backend/.env.example src/backend/.env
cp src/frontend/.env.example src/frontend/.env

# Edit configuration files
# Update with your local settings
```

#### 4. Database Setup
```bash
# Start PostgreSQL with Docker
docker run --name todo-postgres \
  -e POSTGRES_DB=todoapp \
  -e POSTGRES_USER=todoapp \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  -d postgres:15

# Run migrations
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

### VS Code Setup

#### Recommended Extensions
```json
{
  "recommendations": [
    "ms-vscode.vscode-typescript-next",
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode",
    "dbaeumer.vscode-eslint",
    "ms-vscode.vscode-json",
    "redhat.vscode-yaml",
    "ms-kubernetes-tools.vscode-kubernetes-tools"
  ]
}
```

#### Workspace Settings
```json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.preferences.importModuleSpecifier": "relative"
}
```

## Development Process

### Branch Strategy

#### Main Branches
- **main**: Production-ready code
- **develop**: Integration branch for features
- **release/**: Release preparation branches
- **hotfix/**: Critical bug fixes

#### Feature Branches
- **feature/**: New features
- **bugfix/**: Bug fixes
- **refactor/**: Code refactoring
- **docs/**: Documentation updates

### Workflow

#### 1. Create Feature Branch
```bash
# Update main branch
git checkout main
git pull upstream main

# Create feature branch
git checkout -b feature/your-feature-name
```

#### 2. Make Changes
```bash
# Make your changes
# Write tests
# Update documentation

# Stage changes
git add .

# Commit changes
git commit -m "feat: add new feature"
```

#### 3. Push and Create PR
```bash
# Push to your fork
git push origin feature/your-feature-name

# Create pull request on GitHub
```

### Commit Message Format

We use [Conventional Commits](https://www.conventionalcommits.org/) format:

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

#### Types
- **feat**: New feature
- **fix**: Bug fix
- **docs**: Documentation changes
- **style**: Code style changes (formatting, etc.)
- **refactor**: Code refactoring
- **test**: Adding or updating tests
- **chore**: Maintenance tasks

#### Examples
```bash
feat(auth): add two-factor authentication
fix(api): resolve database connection timeout
docs(readme): update installation instructions
test(backend): add unit tests for user service
refactor(frontend): optimize component rendering
```

## Coding Standards

### TypeScript Guidelines

#### Type Safety
```typescript
// Use strict typing
interface User {
  id: number;
  email: string;
  createdAt: Date;
}

// Avoid any type
// ❌ Bad
function processData(data: any) {}

// ✅ Good
function processData(data: User) {}
```

#### Function Definitions
```typescript
// Use explicit return types
function calculateTotal(items: Item[]): number {
  return items.reduce((sum, item) => sum + item.price, 0);
}

// Use arrow functions for simple operations
const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0];
};
```

#### Error Handling
```typescript
// Use specific error types
export class ValidationError extends Error {
  constructor(message: string, public field: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Handle errors appropriately
try {
  const result = await processData(data);
  return result;
} catch (error) {
  if (error instanceof ValidationError) {
    throw new BadRequestError(error.message);
  }
  throw new InternalServerError('Processing failed');
}
```

### React Guidelines

#### Component Structure
```typescript
// Use functional components with hooks
interface TaskItemProps {
  task: Task;
  onToggle: (id: number) => void;
  onEdit: (task: Task) => void;
}

export const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onEdit }) => {
  const handleToggle = useCallback(() => {
    onToggle(task.id);
  }, [onToggle, task.id]);

  return (
    <TaskCard>
      <Checkbox checked={task.completed} onChange={handleToggle} />
      <TaskContent>
        <TaskTitle>{task.title}</TaskTitle>
      </TaskContent>
    </TaskCard>
  );
};
```

#### Hooks Usage
```typescript
// Use custom hooks for business logic
export const useTasks = (filters?: TaskFilters) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);

  const createTask = useCallback(async (taskData: CreateTaskRequest) => {
    setLoading(true);
    try {
      const newTask = await apiService.createTask(taskData);
      setTasks(prev => [newTask, ...prev]);
    } catch (error) {
      // Handle error
    } finally {
      setLoading(false);
    }
  }, []);

  return { tasks, loading, createTask };
};
```

### Backend Guidelines

#### Service Layer
```typescript
// Keep controllers thin
export class TaskController {
  static async createTask(req: Request, res: Response, next: NextFunction) {
    try {
      const task = await TaskService.createTask(req.user.id, req.body);
      res.status(201).json({
        success: true,
        data: task
      });
    } catch (error) {
      next(error);
    }
  }
}

// Put business logic in services
export class TaskService {
  static async createTask(userId: number, data: CreateTaskRequest): Promise<Task> {
    // Validation
    const validatedData = await validateTaskData(data);
    
    // Business logic
    const task = await prisma.task.create({
      data: {
        userId,
        ...validatedData
      }
    });
    
    return task;
  }
}
```

#### Database Operations
```typescript
// Use transactions for complex operations
export class TaskService {
  static async createTaskWithTags(userId: number, data: CreateTaskRequest): Promise<Task> {
    return prisma.$transaction(async (tx) => {
      const task = await tx.task.create({
        data: {
          userId,
          title: data.title,
          description: data.description
        }
      });

      if (data.tags) {
        await tx.taskTag.createMany({
          data: data.tags.map(tag => ({
            taskId: task.id,
            tagId: tag.id
          }))
        });
      }

      return task;
    });
  }
}
```

## Testing Guidelines

### Test Structure

#### Unit Tests
```typescript
// Test individual functions
describe('TaskService', () => {
  describe('createTask', () => {
    it('should create a task successfully', async () => {
      const taskData = {
        title: 'Test Task',
        description: 'Test Description'
      };

      const result = await TaskService.createTask(1, taskData);

      expect(result).toHaveProperty('id');
      expect(result.title).toBe(taskData.title);
    });

    it('should throw error for invalid data', async () => {
      const invalidData = { title: '' };

      await expect(TaskService.createTask(1, invalidData))
        .rejects.toThrow('Title is required');
    });
  });
});
```

#### Integration Tests
```typescript
// Test API endpoints
describe('Task API', () => {
  it('should create task via API', async () => {
    const response = await request(app)
      .post('/api/tasks')
      .set('Authorization', 'Bearer valid-token')
      .send({
        title: 'Test Task',
        description: 'Test Description'
      })
      .expect(201);

    expect(response.body.data).toHaveProperty('id');
  });
});
```

#### E2E Tests
```typescript
// Test user workflows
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

### Test Coverage

#### Coverage Requirements
- **Unit Tests**: 90% coverage
- **Integration Tests**: 80% coverage
- **E2E Tests**: Critical user flows

#### Running Tests
```bash
# Run all tests
npm run test:all

# Run specific test suites
npm run test:unit
npm run test:integration
npm run test:e2e

# Run with coverage
npm run test:coverage
```

## Documentation

### Code Documentation

#### JSDoc Comments
```typescript
/**
 * Creates a new task for the specified user
 * @param userId - The ID of the user creating the task
 * @param taskData - The task data including title, description, etc.
 * @returns Promise<Task> - The created task
 * @throws {ValidationError} When task data is invalid
 * @throws {DatabaseError} When database operation fails
 * @example
 * ```typescript
 * const task = await TaskService.createTask(1, {
 *   title: 'My Task',
 *   description: 'Task description'
 * });
 * ```
 */
export async function createTask(userId: number, taskData: CreateTaskRequest): Promise<Task> {
  // Implementation
}
```

#### README Files
```markdown
# Component Name

Brief description of the component.

## Usage

```typescript
import { ComponentName } from './ComponentName';

<ComponentName prop1="value" prop2={123} />
```

## Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| prop1 | string | Yes | Description of prop1 |
| prop2 | number | No | Description of prop2 |

## Examples

### Basic Usage
```typescript
<ComponentName prop1="Hello" />
```

### Advanced Usage
```typescript
<ComponentName 
  prop1="Hello" 
  prop2={123}
  onAction={handleAction}
/>
```
```

### API Documentation

#### OpenAPI Specification
```yaml
# api.yaml
openapi: 3.0.0
info:
  title: Todo App API
  version: 1.0.0
  description: RESTful API for Todo App

paths:
  /api/tasks:
    get:
      summary: Get all tasks
      parameters:
        - name: completed
          in: query
          schema:
            type: boolean
      responses:
        '200':
          description: List of tasks
          content:
            application/json:
              schema:
                type: object
                properties:
                  success:
                    type: boolean
                  data:
                    type: array
                    items:
                      $ref: '#/components/schemas/Task'
```

## Pull Request Process

### Before Submitting

#### Checklist
- [ ] Code follows style guidelines
- [ ] Tests pass and coverage is maintained
- [ ] Documentation is updated
- [ ] No breaking changes (or properly documented)
- [ ] Security considerations addressed
- [ ] Performance impact assessed
- [ ] Dependencies updated if needed

#### Pre-submission Testing
```bash
# Run all tests
npm run test:all

# Check code quality
npm run lint
npm run type-check

# Build application
npm run build

# Test in different environments
npm run test:cross-browser
```

### PR Template

```markdown
## Description
Brief description of changes.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] E2E tests pass
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No breaking changes

## Screenshots (if applicable)
Add screenshots to help explain your changes.

## Additional Notes
Any additional information for reviewers.
```

### Review Process

#### Review Guidelines
- **Functionality**: Does the code work as intended?
- **Readability**: Is the code easy to understand?
- **Maintainability**: Will this code be easy to maintain?
- **Performance**: Are there any performance implications?
- **Security**: Are there any security concerns?
- **Testing**: Is the code properly tested?

#### Review Timeline
- **Initial Review**: Within 2 business days
- **Follow-up Reviews**: Within 1 business day
- **Final Approval**: Within 3 business days

## Issue Reporting

### Bug Reports

#### Template
```markdown
## Bug Description
Clear and concise description of the bug.

## Steps to Reproduce
1. Go to '...'
2. Click on '....'
3. Scroll down to '....'
4. See error

## Expected Behavior
What you expected to happen.

## Actual Behavior
What actually happened.

## Environment
- OS: [e.g. Windows 10]
- Browser: [e.g. Chrome 90]
- Version: [e.g. 1.0.0]

## Additional Context
Add any other context about the problem here.
```

### Feature Requests

#### Template
```markdown
## Feature Description
Clear and concise description of the feature.

## Use Case
Describe the use case and why this feature would be useful.

## Proposed Solution
Describe your proposed solution.

## Alternatives
Describe any alternative solutions you've considered.

## Additional Context
Add any other context or screenshots about the feature request.
```

## Community Guidelines

### Communication

#### Channels
- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: General discussions and questions
- **Discord**: Real-time chat and community support
- **Email**: security@todo-app.com for security issues

#### Best Practices
- Be respectful and constructive
- Search existing issues before creating new ones
- Provide clear and detailed information
- Use appropriate labels and categories
- Follow the issue templates

### Recognition

#### Contributors
- All contributors are recognized in the project README
- Significant contributors may be invited to join the core team
- Contributors receive recognition in release notes

#### Contribution Types
- **Code**: Bug fixes, features, improvements
- **Documentation**: Guides, tutorials, API docs
- **Testing**: Test cases, bug reports
- **Community**: Help, support, feedback

## Release Process

### Version Numbering

We use [Semantic Versioning](https://semver.org/):
- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes (backward compatible)

### Release Schedule

#### Regular Releases
- **Major**: Every 6 months
- **Minor**: Every 2 months
- **Patch**: As needed

#### Release Process
1. **Planning**: Feature planning and prioritization
2. **Development**: Feature development and testing
3. **Testing**: Beta testing and feedback
4. **Release**: Final testing and release
5. **Maintenance**: Bug fixes and updates

### Release Notes

#### Format
```markdown
## [Version] - YYYY-MM-DD

### Added
- New features

### Changed
- Changes to existing functionality

### Fixed
- Bug fixes

### Removed
- Deprecated features

### Security
- Security updates
```

## Getting Help

### Resources

#### Documentation
- **API Docs**: https://docs.todo-app.com/api
- **User Guide**: https://docs.todo-app.com/user-guide
- **Developer Guide**: https://docs.todo-app.com/developer-guide

#### Community
- **Discord**: https://discord.gg/todo-app
- **Stack Overflow**: tag: todo-app
- **Reddit**: r/todoapp

#### Support
- **Email**: support@todo-app.com
- **GitHub Issues**: https://github.com/your-org/todo-app/issues

### Mentorship

#### New Contributors
- **Onboarding**: Detailed setup guide
- **Mentorship**: Pair programming sessions
- **Documentation**: Comprehensive guides
- **Community**: Welcoming environment

#### Experienced Contributors
- **Leadership**: Lead feature development
- **Mentoring**: Help new contributors
- **Architecture**: Design decisions
- **Review**: Code review and feedback

---

**Thank you for contributing to Todo App! Your contributions help make this project better for everyone. 🚀**

