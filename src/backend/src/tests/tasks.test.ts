import request from 'supertest'
import { PrismaClient } from '@prisma/client'

// Import app after environment variables are set
let app: any

const prisma = new PrismaClient()

describe('Tasks Endpoints', () => {
  let accessToken: string
  let userId: number

  beforeEach(async () => {
    // Import app after environment variables are set
    if (!app) {
      const { app: importedApp } = await import('../index')
      app = importedApp
    }
    
    // Clean up test data in correct order (tasks first, then users)
    await prisma.task.deleteMany()
    await prisma.user.deleteMany()

    // Create a test user and get token
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'Password123!'
      })

    if (registerResponse.status !== 201) {
      throw new Error(`Registration failed: ${registerResponse.status} - ${JSON.stringify(registerResponse.body)}`)
    }

    accessToken = registerResponse.body.data.accessToken
    userId = registerResponse.body.data.user.id
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  describe('GET /api/tasks', () => {
    it('should return empty array for new user', async () => {
      const response = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)

      expect(response.body.data).toEqual([])
    })

    it('should return 401 without token', async () => {
      await request(app)
        .get('/api/tasks')
        .expect(401)
    })
  })

  describe('POST /api/tasks', () => {
    it('should create a new task', async () => {
      const taskData = {
        title: 'Test Task',
        description: 'Test Description',
        priority: 'medium',
        dueDate: '2024-12-31'
      }

      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(taskData)
        .expect(201)

      expect(response.body.data).toHaveProperty('id')
      expect(response.body.data.title).toBe(taskData.title)
      expect(response.body.data.description).toBe(taskData.description)
      expect(response.body.data.priority).toBe(taskData.priority)
      expect(response.body.data.completed).toBe(false)
    })

    it('should return 400 for missing title', async () => {
      const taskData = {
        description: 'Test Description'
      }

      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(taskData)
        .expect(400)
    })

    it('should return 400 for empty title', async () => {
      const taskData = {
        title: '',
        description: 'Test Description'
      }

      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(taskData)
        .expect(400)
    })

    it('should return 401 without token', async () => {
      const taskData = {
        title: 'Test Task',
        description: 'Test Description'
      }

      await request(app)
        .post('/api/tasks')
        .send(taskData)
        .expect(401)
    })
  })

  describe('PUT /api/tasks/:id', () => {
    let taskId: number

    beforeEach(async () => {
      // Create a test task
      const taskData = {
        title: 'Test Task',
        description: 'Test Description',
        priority: 'medium'
      }

      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(taskData)

      taskId = response.body.data.id
    })

    it('should update task', async () => {
      const updateData = {
        title: 'Updated Task',
        description: 'Updated Description',
        priority: 'high',
        completed: true
      }

      const response = await request(app)
        .put(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateData)
        .expect(200)

      expect(response.body.data.title).toBe(updateData.title)
      expect(response.body.data.description).toBe(updateData.description)
      expect(response.body.data.priority).toBe(updateData.priority)
      expect(response.body.data.completed).toBe(updateData.completed)
    })

    it('should return 404 for non-existent task', async () => {
      const updateData = {
        title: 'Updated Task'
      }

      await request(app)
        .put('/api/tasks/99999')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateData)
        .expect(404)
    })

    it('should return 401 without token', async () => {
      const updateData = {
        title: 'Updated Task'
      }

      await request(app)
        .put(`/api/tasks/${taskId}`)
        .send(updateData)
        .expect(401)
    })
  })

  describe('DELETE /api/tasks/:id', () => {
    let taskId: number

    beforeEach(async () => {
      // Create a test task
      const taskData = {
        title: 'Test Task',
        description: 'Test Description'
      }

      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(taskData)

      if (response.status !== 201) {
        console.error('Task creation failed:', response.body)
        throw new Error(`Task creation failed with status ${response.status}: ${JSON.stringify(response.body)}`)
      }

      taskId = response.body.data.id
    })

    it('should delete task', async () => {
      await request(app)
        .delete(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)

      // Verify task is deleted
      await request(app)
        .get(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404)
    })

    it('should return 404 for non-existent task', async () => {
      await request(app)
        .delete('/api/tasks/99999')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404)
    })

    it('should return 401 without token', async () => {
      await request(app)
        .delete(`/api/tasks/${taskId}`)
        .expect(401)
    })
  })

  describe('GET /api/tasks/:id', () => {
    let taskId: number

    beforeEach(async () => {
      // Create a test task
      const taskData = {
        title: 'Test Task',
        description: 'Test Description',
        priority: 'high'
      }

      const response = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(taskData)

      taskId = response.body.data.id
    })

    it('should return task by id', async () => {
      const response = await request(app)
        .get(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)

      expect(response.body.data.id).toBe(taskId)
      expect(response.body.data.title).toBe('Test Task')
      expect(response.body.data.description).toBe('Test Description')
      expect(response.body.data.priority).toBe('high')
    })

    it('should return 404 for non-existent task', async () => {
      await request(app)
        .get('/api/tasks/99999')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404)
    })

    it('should return 401 without token', async () => {
      await request(app)
        .get(`/api/tasks/${taskId}`)
        .expect(401)
    })
  })
})
