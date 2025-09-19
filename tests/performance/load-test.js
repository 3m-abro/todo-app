import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
export let errorRate = new Rate('errors');

// Test configuration
export let options = {
  stages: [
    { duration: '2m', target: 10 }, // Ramp up to 10 users
    { duration: '5m', target: 10 }, // Stay at 10 users
    { duration: '2m', target: 20 }, // Ramp up to 20 users
    { duration: '5m', target: 20 }, // Stay at 20 users
    { duration: '2m', target: 0 },  // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests must complete below 500ms
    http_req_failed: ['rate<0.1'],    // Error rate must be below 10%
    errors: ['rate<0.1'],             // Custom error rate must be below 10%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';

// Test data
const testUser = {
  email: 'test@example.com',
  password: 'TestPassword123!',
};

const testTask = {
  title: 'Load Test Task',
  description: 'This is a task created during load testing',
  priority: 'medium',
  status: 'open',
};

let authToken = '';

export function setup() {
  // Register a test user
  const registerResponse = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify(testUser), {
    headers: { 'Content-Type': 'application/json' },
  });
  
  if (registerResponse.status !== 201) {
    console.log('Failed to register test user, trying to login instead');
    const loginResponse = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify(testUser), {
      headers: { 'Content-Type': 'application/json' },
    });
    
    if (loginResponse.status === 200) {
      authToken = loginResponse.json('data.accessToken');
    }
  } else {
    authToken = registerResponse.json('data.accessToken');
  }
  
  return { authToken };
}

export default function(data) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.authToken}`,
  };

  // Test 1: Get tasks
  let response = http.get(`${BASE_URL}/api/tasks`, { headers });
  let success = check(response, {
    'get tasks status is 200': (r) => r.status === 200,
    'get tasks response time < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(!success);

  // Test 2: Create a task
  response = http.post(`${BASE_URL}/api/tasks`, JSON.stringify(testTask), { headers });
  success = check(response, {
    'create task status is 201': (r) => r.status === 201,
    'create task response time < 1000ms': (r) => r.timings.duration < 1000,
  });
  errorRate.add(!success);

  let taskId = null;
  if (response.status === 201) {
    taskId = response.json('data.id');
  }

  // Test 3: Get task by ID
  if (taskId) {
    response = http.get(`${BASE_URL}/api/tasks/${taskId}`, { headers });
    success = check(response, {
      'get task by id status is 200': (r) => r.status === 200,
      'get task by id response time < 300ms': (r) => r.timings.duration < 300,
    });
    errorRate.add(!success);
  }

  // Test 4: Update task
  if (taskId) {
    const updateData = { ...testTask, completed: true };
    response = http.put(`${BASE_URL}/api/tasks/${taskId}`, JSON.stringify(updateData), { headers });
    success = check(response, {
      'update task status is 200': (r) => r.status === 200,
      'update task response time < 500ms': (r) => r.timings.duration < 500,
    });
    errorRate.add(!success);
  }

  // Test 5: Get task stats
  response = http.get(`${BASE_URL}/api/tasks/stats`, { headers });
  success = check(response, {
    'get task stats status is 200': (r) => r.status === 200,
    'get task stats response time < 300ms': (r) => r.timings.duration < 300,
  });
  errorRate.add(!success);

  // Test 6: Search tasks
  response = http.get(`${BASE_URL}/api/tasks/search?query=test`, { headers });
  success = check(response, {
    'search tasks status is 200': (r) => r.status === 200,
    'search tasks response time < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(!success);

  // Test 7: Delete task
  if (taskId) {
    response = http.del(`${BASE_URL}/api/tasks/${taskId}`, null, { headers });
    success = check(response, {
      'delete task status is 200': (r) => r.status === 200,
      'delete task response time < 500ms': (r) => r.timings.duration < 500,
    });
    errorRate.add(!success);
  }

  sleep(1); // Wait 1 second between iterations
}

export function teardown(data) {
  // Cleanup: Delete test user if needed
  console.log('Load test completed');
}
