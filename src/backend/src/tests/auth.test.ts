import request from 'supertest'
import { PrismaClient } from '@prisma/client'

// Import app after environment variables are set
let app: any

const prisma = new PrismaClient()

describe('Authentication Endpoints', () => {
  let testCounter = 0

  beforeEach(async () => {
    // Import app after environment variables are set
    if (!app) {
      const { app: importedApp } = await import('../index')
      app = importedApp
    }
    
    testCounter++
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  describe('POST /api/auth/register', () => {
    beforeEach(async () => {
      // Clean up test data for registration tests
      await prisma.user.deleteMany()
    })

    it('should register a new user successfully', async () => {
      const userData = {
        name: 'Test User',
        email: 'test-1758256774@example.com',
        password: 'Password123!'
      }

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201)

      expect(response.body.data).toHaveProperty('accessToken')
      expect(response.body.data).toHaveProperty('refreshToken')
      expect(response.body.data).toHaveProperty('user')
      expect(response.body.data.user.email).toBe(userData.email)
      expect(response.body.data.user.name).toBe(userData.name)
    })

    it('should return 400 for invalid email', async () => {
      const userData = {
        name: 'Test User',
        email: 'invalid-email',
        password: 'Password123!'
      }

      await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400)
    })

    it('should return 400 for weak password', async () => {
      const userData = {
        name: 'Test User',
        email: 'test-1758256774@example.com',
        password: '123'
      }

      await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400)
    })

    it('should return 409 for duplicate email', async () => {
      const testEmail = `test-${testCounter}@example.com`
      const userData = {
        name: 'Test User',
        email: testEmail,
        password: 'Password123!'
      }

      // Register first user
      await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201)

      // Try to register with same email
      await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(409)
    })
  })

  describe('POST /api/auth/login', () => {
    let testEmail: string

    beforeEach(async () => {
      testEmail = `test-${testCounter}@example.com`
      
      // Clean up test data for login tests
      await prisma.user.deleteMany()
      
      // Create a test user
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: testEmail,
          password: 'Password123!'
        })
    })

    it('should login with valid credentials', async () => {
      const loginData = {
        email: testEmail,
        password: 'Password123!'
      }

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200)

      expect(response.body.data).toHaveProperty('accessToken')
      expect(response.body.data).toHaveProperty('refreshToken')
      expect(response.body.data).toHaveProperty('user')
    })

    it('should return 401 for invalid credentials', async () => {
      // First register a user with unique email
      const userData = {
        name: 'Test User',
        email: `test-invalid-${testCounter}@example.com`,
        password: 'Password123!'
      }
      
      await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201)

      // Now try to login with wrong password
      const loginData = {
        email: `test-invalid-${testCounter}@example.com`,
        password: 'WrongPassword123!'
      }

      await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401)
    })

    it('should return 401 for non-existent user', async () => {
      const loginData = {
        email: 'nonexistent@example.com',
        password: 'Password123!'
      }

      await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401)
    })
  })

  describe('GET /api/auth/profile', () => {
    let accessToken: string
    let testEmail: string

    beforeEach(async () => {
      testEmail = `test-${testCounter}@example.com`
      
      // Clean up test data for profile tests
      await prisma.user.deleteMany()
      
      // Register user
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: testEmail,
          password: 'Password123!'
        })
        .expect(201)

      // Login to get token
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: 'Password123!'
        })
        .expect(200)

      accessToken = loginResponse.body.data.accessToken
    })

    it('should return user profile with valid token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)

      expect(response.body.data).toHaveProperty('id')
      expect(response.body.data).toHaveProperty('email', testEmail)
      expect(response.body.data).toHaveProperty('name', 'Test User')
    })

    it('should return 401 without token', async () => {
      await request(app)
        .get('/api/auth/profile')
        .expect(401)
    })

    it('should return 401 with invalid token', async () => {
      await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401)
    })
  })

  describe('PUT /api/auth/profile', () => {
    let accessToken: string
    let testEmail: string

    beforeEach(async () => {
      testEmail = `test-${testCounter}@example.com`
      
      // Register and login to get token
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: testEmail,
          password: 'Password123!'
        })

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: 'Password123!'
        })

      accessToken = loginResponse.body.data.accessToken
    })

    it('should update user profile', async () => {
      const updateData = {
        name: 'Updated User',
        email: 'updated@example.com',
        theme: 'dark'
      }

      const response = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateData)
        .expect(200)

      expect(response.body.data.name).toBe(updateData.name)
      expect(response.body.data.email).toBe(updateData.email)
      expect(response.body.data.theme).toBe(updateData.theme)
    })

    it('should return 400 for invalid email', async () => {
      const updateData = {
        email: 'invalid-email'
      }

      await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateData)
        .expect(400)
    })
  })

  describe('PUT /api/auth/change-password', () => {
    let accessToken: string
    let testEmail: string

    beforeEach(async () => {
      testEmail = `test-${testCounter}@example.com`
      
      // Clean up test data for change password tests
      await prisma.user.deleteMany()
      
      // Register and login to get token
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: testEmail,
          password: 'Password123!'
        })

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: 'Password123!'
        })

      accessToken = loginResponse.body.data.accessToken
    })

    it('should change password successfully', async () => {
      const passwordData = {
        currentPassword: 'Password123!',
        newPassword: 'NewPassword123!',
        confirmPassword: 'NewPassword123!'
      }

      await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(passwordData)
        .expect(200)

      // Verify old password doesn't work
      await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: 'Password123!'
        })
        .expect(401)

      // Verify new password works
      await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: 'NewPassword123!'
        })
        .expect(200)
    })

    it('should return 400 for incorrect current password', async () => {
      const passwordData = {
        currentPassword: 'wrongpassword',
        newPassword: 'NewPassword123!',
        confirmPassword: 'NewPassword123!'
      }

      await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(passwordData)
        .expect(400)
    })

    it('should return 400 for password mismatch', async () => {
      const passwordData = {
        currentPassword: 'Password123!',
        newPassword: 'NewPassword123!',
        confirmPassword: 'DifferentPassword123!'
      }

      await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(passwordData)
        .expect(400)
    })
  })
})
