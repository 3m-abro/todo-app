// Debug JWT token generation and validation
process.env.NODE_ENV = 'test'
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-for-jwt-token-generation-and-validation'
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-for-jwt-token-generation-and-validation'

const jwt = require('jsonwebtoken')

// Generate a token
const token = jwt.sign(
  { userId: 1, email: 'test@example.com', type: 'access' },
  'test-access-secret-key-for-jwt-token-generation-and-validation',
  { expiresIn: '15m' }
)

console.log('Generated token:', token)

// Try to verify it
try {
  const decoded = jwt.verify(token, 'test-access-secret-key-for-jwt-token-generation-and-validation')
  console.log('Token verified successfully:', decoded)
} catch (error) {
  console.error('Token verification failed:', error.message)
}
