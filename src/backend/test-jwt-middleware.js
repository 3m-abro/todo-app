// Test JWT middleware directly
process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-for-jwt-token-generation-and-validation'
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-for-jwt-token-generation-and-validation'

const jwt = require('jsonwebtoken')
const { authenticateToken } = require('./dist/middleware/auth')

// Generate a test token
const token = jwt.sign(
  { userId: 1, email: 'test@example.com', type: 'access' },
  'test-access-secret-key-for-jwt-token-generation-and-validation',
  { expiresIn: '15m' }
)

console.log('Generated token:', token)

// Create a mock request object
const mockReq = {
  headers: {
    authorization: `Bearer ${token}`
  },
  path: '/api/auth/profile'
}

const mockRes = {
  status: (code) => ({
    json: (data) => {
      console.log('Response status:', code)
      console.log('Response data:', data)
    }
  })
}

const mockNext = () => {
  console.log('Next called - middleware passed')
}

// Test the middleware
console.log('Testing JWT middleware...')
authenticateToken(mockReq, mockRes, mockNext)
