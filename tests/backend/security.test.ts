import request from 'supertest';
import app from '../../src/backend/src/index';

describe('Security Tests', () => {
  describe('Security Headers', () => {
    it('should include security headers', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBe('DENY');
      expect(response.headers['x-xss-protection']).toBe('1; mode=block');
      expect(response.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    });

    it('should include HSTS header in production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.headers['strict-transport-security']).toContain('max-age=31536000');
      expect(response.headers['strict-transport-security']).toContain('includeSubDomains');

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('Input Sanitization', () => {
    it('should sanitize XSS attempts in task creation', async () => {
      const maliciousData = {
        title: '<script>alert("xss")</script>',
        description: 'javascript:alert("xss")',
      };

      const response = await request(app)
        .post('/api/tasks')
        .send(maliciousData)
        .expect(400); // Should be rejected by validation

      expect(response.body.error).toBe('Validation Error');
    });

    it('should sanitize SQL injection attempts', async () => {
      const maliciousData = {
        title: "'; DROP TABLE tasks; --",
        description: "1' OR '1'='1",
      };

      const response = await request(app)
        .post('/api/tasks')
        .send(maliciousData)
        .expect(400); // Should be rejected by validation

      expect(response.body.error).toBe('Validation Error');
    });
  });

  describe('Rate Limiting', () => {
    it('should apply rate limiting to API endpoints', async () => {
      // Make multiple requests to trigger rate limiting
      const requests = Array(101).fill(null).map(() =>
        request(app).get('/api/health')
      );

      const responses = await Promise.all(requests);
      
      // Check that some requests are rate limited
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });

    it('should apply stricter rate limiting to auth endpoints', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'Password123!',
      };

      // Make multiple login attempts
      const requests = Array(6).fill(null).map(() =>
        request(app).post('/api/auth/login').send(userData)
      );

      const responses = await Promise.all(requests);
      
      // Check that some requests are rate limited
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });
  });

  describe('CSRF Protection', () => {
    it('should require CSRF token for state-changing operations', async () => {
      const taskData = {
        title: 'Test Task',
        description: 'Test Description',
      };

      const response = await request(app)
        .post('/api/tasks')
        .send(taskData)
        .expect(403); // Should be rejected due to missing CSRF token

      expect(response.body.error).toBe('Forbidden');
      expect(response.body.message).toBe('CSRF token not found');
    });

    it('should allow GET requests without CSRF token', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('Request Size Validation', () => {
    it('should reject oversized requests', async () => {
      const largeData = {
        title: 'a'.repeat(1024 * 1024), // 1MB string
      };

      const response = await request(app)
        .post('/api/tasks')
        .send(largeData)
        .expect(413);

      expect(response.body.error).toBe('Payload Too Large');
    });
  });

  describe('CORS Configuration', () => {
    it('should include CORS headers', async () => {
      const response = await request(app)
        .options('/api/health')
        .expect(200);

      expect(response.headers['access-control-allow-origin']).toBeDefined();
      expect(response.headers['access-control-allow-credentials']).toBe('true');
    });

    it('should reject requests from unauthorized origins', async () => {
      const response = await request(app)
        .get('/api/health')
        .set('Origin', 'https://malicious-site.com')
        .expect(200); // CORS is handled by the browser, server still responds

      // The actual CORS validation happens at the browser level
      expect(response.headers['access-control-allow-origin']).not.toBe('https://malicious-site.com');
    });
  });

  describe('Error Handling', () => {
    it('should not leak sensitive information in error messages', async () => {
      const response = await request(app)
        .get('/api/nonexistent-endpoint')
        .expect(404);

      expect(response.body.message).not.toContain('stack');
      expect(response.body.message).not.toContain('error');
      expect(response.body.message).toBe('Route GET /api/nonexistent-endpoint not found');
    });

    it('should sanitize error messages in production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const response = await request(app)
        .get('/api/nonexistent-endpoint')
        .expect(404);

      expect(response.body.message).toBe('Route GET /api/nonexistent-endpoint not found');
      expect(response.body.stack).toBeUndefined();

      process.env.NODE_ENV = originalEnv;
    });
  });
});
