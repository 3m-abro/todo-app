import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
export let errorRate = new Rate('errors');
export let responseTime = new Trend('response_time');
export let throughput = new Trend('throughput');

// Test configuration
export let options = {
  stages: [
    { duration: '1m', target: 10 },   // Ramp up to 10 users
    { duration: '2m', target: 10 },   // Stay at 10 users
    { duration: '1m', target: 50 },   // Ramp up to 50 users
    { duration: '3m', target: 50 },   // Stay at 50 users
    { duration: '1m', target: 100 },  // Ramp up to 100 users
    { duration: '3m', target: 100 },  // Stay at 100 users
    { duration: '1m', target: 200 },  // Ramp up to 200 users
    { duration: '3m', target: 200 },  // Stay at 200 users
    { duration: '2m', target: 0 },    // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests must complete below 1000ms
    http_req_failed: ['rate<0.05'],    // Error rate must be below 5%
    errors: ['rate<0.05'],             // Custom error rate must be below 5%
    response_time: ['p(95)<1000'],     // 95% of response times must be below 1000ms
  },
};

// Base URL
const BASE_URL = 'http://localhost:3001/api';

// Test data
const testUsers = [
  { email: 'user1@test.com', password: 'password123' },
  { email: 'user2@test.com', password: 'password123' },
  { email: 'user3@test.com', password: 'password123' },
  { email: 'user4@test.com', password: 'password123' },
  { email: 'user5@test.com', password: 'password123' },
];

let authToken = null;

export function setup() {
  // Login and get auth token
  const loginData = testUsers[0];
  const loginResponse = http.post(`${BASE_URL}/auth/login`, JSON.stringify(loginData), {
    headers: { 'Content-Type': 'application/json' },
  });
  
  if (loginResponse.status === 200) {
    const loginResult = JSON.parse(loginResponse.body);
    return { authToken: loginResult.token };
  }
  
  return { authToken: null };
}

export default function(data) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.authToken}`,
  };

  // Test 1: Get all tasks
  const getTasksResponse = http.get(`${BASE_URL}/tasks`, { headers });
  const getTasksSuccess = check(getTasksResponse, {
    'GET /tasks status is 200': (r) => r.status === 200,
    'GET /tasks response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  if (!getTasksSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  responseTime.add(getTasksResponse.timings.duration);
  throughput.add(1);

  // Test 2: Create a new task
  const newTask = {
    title: `Stress Test Task ${Date.now()}`,
    description: 'This is a stress test task',
    priority: 'medium',
    status: 'todo',
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
  
  const createTaskResponse = http.post(`${BASE_URL}/tasks`, JSON.stringify(newTask), { headers });
  const createTaskSuccess = check(createTaskResponse, {
    'POST /tasks status is 201': (r) => r.status === 201,
    'POST /tasks response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  if (!createTaskSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  responseTime.add(createTaskResponse.timings.duration);
  throughput.add(1);

  // Test 3: Update a task (if we have tasks)
  if (getTasksResponse.status === 200) {
    const tasks = JSON.parse(getTasksResponse.body);
    if (tasks.length > 0) {
      const taskId = tasks[0].id;
      const updateData = {
        title: `Updated Task ${Date.now()}`,
        status: 'in_progress',
      };
      
      const updateTaskResponse = http.put(`${BASE_URL}/tasks/${taskId}`, JSON.stringify(updateData), { headers });
      const updateTaskSuccess = check(updateTaskResponse, {
        'PUT /tasks/:id status is 200': (r) => r.status === 200,
        'PUT /tasks/:id response time < 500ms': (r) => r.timings.duration < 500,
      });
      
      if (!updateTaskSuccess) {
        errorRate.add(1);
      } else {
        errorRate.add(0);
      }
      
      responseTime.add(updateTaskResponse.timings.duration);
      throughput.add(1);
    }
  }

  // Test 4: Get task statistics
  const statsResponse = http.get(`${BASE_URL}/tasks/stats`, { headers });
  const statsSuccess = check(statsResponse, {
    'GET /tasks/stats status is 200': (r) => r.status === 200,
    'GET /tasks/stats response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  if (!statsSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  responseTime.add(statsResponse.timings.duration);
  throughput.add(1);

  // Test 5: Search tasks
  const searchResponse = http.get(`${BASE_URL}/tasks?search=test`, { headers });
  const searchSuccess = check(searchResponse, {
    'GET /tasks?search status is 200': (r) => r.status === 200,
    'GET /tasks?search response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  if (!searchSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  responseTime.add(searchResponse.timings.duration);
  throughput.add(1);

  // Random sleep between 0.5 and 2 seconds
  sleep(Math.random() * 1.5 + 0.5);
}

export function teardown(data) {
  // Cleanup: Delete test tasks if needed
  console.log('Stress test completed');
}


