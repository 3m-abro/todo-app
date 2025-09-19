import request from 'supertest'
import { app } from '../index'

describe('Health Endpoint', () => {
  it('should return health status', async () => {
    const response = await request(app)
      .get('/api/health')
      .expect(200)

    expect(response.body).toHaveProperty('status', 'healthy')
    expect(response.body).toHaveProperty('timestamp')
    expect(response.body).toHaveProperty('uptime')
  })

  it('should include memory usage information', async () => {
    const response = await request(app)
      .get('/api/health')
      .expect(200)

    expect(response.body).toHaveProperty('memory')
    expect(response.body.memory).toHaveProperty('rss')
    expect(response.body.memory).toHaveProperty('heapTotal')
    expect(response.body.memory).toHaveProperty('heapUsed')
  })
})
