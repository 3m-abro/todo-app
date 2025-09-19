import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
export let errorRate = new Rate('errors');
export let responseTime = new Trend('response_time');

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

// Base URL
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';

// Test data
const testUsers = [
  { email: 'user1@test.com', password: 'password123' },
  { email: 'user2@test.com', password: 'password123' },
  { email: 'user3@test.com', password: 'password123' },
];

let authTokens = {};

// Setup function - runs once before the test
export function setup() {
  console.log('Setting up test data...');
  
  // Register test users
  for (let user of testUsers) {
    const registerResponse = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify(user), {
      headers: { 'Content-Type': 'application/json' },
    });
    
    if (registerResponse.status === 201) {
      console.log(`Registered user: ${user.email}`);
    }
  }
  
  // Login and get auth tokens
  for (let user of testUsers) {
    const loginResponse = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({
      email: user.email,
      password: user.password,
    }), {
      headers: { 'Content-Type': 'application/json' },
    });
    
    if (loginResponse.status === 200) {
      const loginData = JSON.parse(loginResponse.body);
      authTokens[user.email] = loginData.accessToken;
      console.log(`Logged in user: ${user.email}`);
    }
  }
  
  return { authTokens };
}

// Main test function
export default function(data) {
  const user = testUsers[Math.floor(Math.random() * testUsers.length)];
  const token = data.authTokens[user.email];
  
  if (!token) {
    console.error(`No auth token for user: ${user.email}`);
    return;
  }
  
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
  
  // Test 1: Get tasks
  let response = http.get(`${BASE_URL}/api/tasks`, { headers });
  let success = check(response, {
    'get tasks status is 200': (r) => r.status === 200,
    'get tasks response time < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  
  sleep(1);
  
  // Test 2: Create task
  const taskData = {
    title: `Load test task ${Date.now()}`,
    description: 'This is a load test task',
    priority: 'medium',
    status: 'open',
  };
  
  response = http.post(`${BASE_URL}/api/tasks`, JSON.stringify(taskData), { headers });
  success = check(response, {
    'create task status is 201': (r) => r.status === 201,
    'create task response time < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  
  sleep(1);
  
  // Test 3: Update task (if we have tasks)
  if (response.status === 201) {
    const createdTask = JSON.parse(response.body);
    const updateData = {
      title: `Updated load test task ${Date.now()}`,
      status: 'in_progress',
    };
    
    response = http.put(`${BASE_URL}/api/tasks/${createdTask.data.id}`, JSON.stringify(updateData), { headers });
    success = check(response, {
      'update task status is 200': (r) => r.status === 200,
      'update task response time < 500ms': (r) => r.timings.duration < 500,
    });
    errorRate.add(!success);
    responseTime.add(response.timings.duration);
  }
  
  sleep(1);
  
  // Test 4: Get task by ID
  if (response.status === 200) {
    const updatedTask = JSON.parse(response.body);
    response = http.get(`${BASE_URL}/api/tasks/${updatedTask.data.id}`, { headers });
    success = check(response, {
      'get task by id status is 200': (r) => r.status === 200,
      'get task by id response time < 500ms': (r) => r.timings.duration < 500,
    });
    errorRate.add(!success);
    responseTime.add(response.timings.duration);
  }
  
  sleep(1);
  
  // Test 5: Search tasks
  response = http.get(`${BASE_URL}/api/tasks?search=load%20test`, { headers });
  success = check(response, {
    'search tasks status is 200': (r) => r.status === 200,
    'search tasks response time < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  
  sleep(1);
  
  // Test 6: Get task stats
  response = http.get(`${BASE_URL}/api/tasks/stats`, { headers });
  success = check(response, {
    'get task stats status is 200': (r) => r.status === 200,
    'get task stats response time < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  
  sleep(1);
}

// Teardown function - runs once after the test
export function teardown(data) {
  console.log('Cleaning up test data...');
  
  // Clean up test users (optional)
  for (let user of testUsers) {
    const token = data.authTokens[user.email];
    if (token) {
      // Delete user account (if endpoint exists)
      const deleteResponse = http.del(`${BASE_URL}/api/auth/account`, null, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      
      if (deleteResponse.status === 200) {
        console.log(`Deleted user: ${user.email}`);
      }
    }
  }
}

