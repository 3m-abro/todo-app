import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
export let errorRate = new Rate('errors');
export let responseTime = new Trend('response_time');
export let queryTime = new Trend('query_time');
export let connectionTime = new Trend('connection_time');

// Test configuration
export let options = {
  stages: [
    { duration: '1m', target: 5 },   // Ramp up to 5 users
    { duration: '2m', target: 5 },   // Stay at 5 users
    { duration: '1m', target: 10 },  // Ramp up to 10 users
    { duration: '3m', target: 10 },  // Stay at 10 users
    { duration: '1m', target: 20 },  // Ramp up to 20 users
    { duration: '3m', target: 20 },  // Stay at 20 users
    { duration: '2m', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests must complete below 1000ms
    http_req_failed: ['rate<0.05'],    // Error rate must be below 5%
    errors: ['rate<0.05'],             // Custom error rate must be below 5%
    query_time: ['p(95)<500'],         // 95% of queries must complete below 500ms
  },
};

// Base URL
const API_URL = 'http://localhost:3001/api';

// Test data
const testUser = {
  email: 'db-perf-test@example.com',
  password: 'password123'
};

let authToken = null;

export function setup() {
  // Login and get auth token
  const loginResponse = http.post(`${API_URL}/auth/login`, JSON.stringify(testUser), {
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

  // Test 1: Simple SELECT query (get all tasks)
  const getTasksStartTime = Date.now();
  const getTasksResponse = http.get(`${API_URL}/tasks`, { headers });
  const getTasksQueryTime = Date.now() - getTasksStartTime;
  
  const getTasksSuccess = check(getTasksResponse, {
    'GET /tasks status is 200': (r) => r.status === 200,
    'GET /tasks query time < 200ms': (r) => getTasksQueryTime < 200,
    'GET /tasks response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  if (!getTasksSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  queryTime.add(getTasksQueryTime);
  responseTime.add(getTasksResponse.timings.duration);

  // Test 2: Complex SELECT with JOIN (get tasks with user info)
  const getTasksWithUserStartTime = Date.now();
  const getTasksWithUserResponse = http.get(`${API_URL}/tasks?include=user`, { headers });
  const getTasksWithUserQueryTime = Date.now() - getTasksWithUserStartTime;
  
  const getTasksWithUserSuccess = check(getTasksWithUserResponse, {
    'GET /tasks?include=user status is 200': (r) => r.status === 200,
    'GET /tasks?include=user query time < 300ms': (r) => getTasksWithUserQueryTime < 300,
    'GET /tasks?include=user response time < 600ms': (r) => r.timings.duration < 600,
  });
  
  if (!getTasksWithUserSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  queryTime.add(getTasksWithUserQueryTime);
  responseTime.add(getTasksWithUserResponse.timings.duration);

  // Test 3: INSERT query (create new task)
  const newTask = {
    title: `DB Perf Test Task ${Date.now()}`,
    description: 'This is a database performance test task',
    priority: 'medium',
    status: 'todo',
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
  
  const createTaskStartTime = Date.now();
  const createTaskResponse = http.post(`${API_URL}/tasks`, JSON.stringify(newTask), { headers });
  const createTaskQueryTime = Date.now() - createTaskStartTime;
  
  const createTaskSuccess = check(createTaskResponse, {
    'POST /tasks status is 201': (r) => r.status === 201,
    'POST /tasks query time < 200ms': (r) => createTaskQueryTime < 200,
    'POST /tasks response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  if (!createTaskSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  queryTime.add(createTaskQueryTime);
  responseTime.add(createTaskResponse.timings.duration);

  // Test 4: UPDATE query (update task)
  if (createTaskResponse.status === 201) {
    const createdTask = JSON.parse(createTaskResponse.body);
    const taskId = createdTask.id;
    
    const updateData = {
      title: `Updated DB Perf Test Task ${Date.now()}`,
      status: 'in_progress',
    };
    
    const updateTaskStartTime = Date.now();
    const updateTaskResponse = http.put(`${API_URL}/tasks/${taskId}`, JSON.stringify(updateData), { headers });
    const updateTaskQueryTime = Date.now() - updateTaskStartTime;
    
    const updateTaskSuccess = check(updateTaskResponse, {
      'PUT /tasks/:id status is 200': (r) => r.status === 200,
      'PUT /tasks/:id query time < 200ms': (r) => updateTaskQueryTime < 200,
      'PUT /tasks/:id response time < 500ms': (r) => r.timings.duration < 500,
    });
    
    if (!updateTaskSuccess) {
      errorRate.add(1);
    } else {
      errorRate.add(0);
    }
    
    queryTime.add(updateTaskQueryTime);
    responseTime.add(updateTaskResponse.timings.duration);
  }

  // Test 5: Complex SELECT with WHERE and ORDER BY (search and sort)
  const searchStartTime = Date.now();
  const searchResponse = http.get(`${API_URL}/tasks?search=test&sortBy=createdAt&sortOrder=desc`, { headers });
  const searchQueryTime = Date.now() - searchStartTime;
  
  const searchSuccess = check(searchResponse, {
    'GET /tasks?search&sort status is 200': (r) => r.status === 200,
    'GET /tasks?search&sort query time < 300ms': (r) => searchQueryTime < 300,
    'GET /tasks?search&sort response time < 600ms': (r) => r.timings.duration < 600,
  });
  
  if (!searchSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  queryTime.add(searchQueryTime);
  responseTime.add(searchResponse.timings.duration);

  // Test 6: Aggregation query (get task statistics)
  const statsStartTime = Date.now();
  const statsResponse = http.get(`${API_URL}/tasks/stats`, { headers });
  const statsQueryTime = Date.now() - statsStartTime;
  
  const statsSuccess = check(statsResponse, {
    'GET /tasks/stats status is 200': (r) => r.status === 200,
    'GET /tasks/stats query time < 200ms': (r) => statsQueryTime < 200,
    'GET /tasks/stats response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  if (!statsSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  queryTime.add(statsQueryTime);
  responseTime.add(statsResponse.timings.duration);

  // Test 7: Pagination query (get tasks with pagination)
  const paginationStartTime = Date.now();
  const paginationResponse = http.get(`${API_URL}/tasks?page=1&limit=10`, { headers });
  const paginationQueryTime = Date.now() - paginationStartTime;
  
  const paginationSuccess = check(paginationResponse, {
    'GET /tasks?page&limit status is 200': (r) => r.status === 200,
    'GET /tasks?page&limit query time < 200ms': (r) => paginationQueryTime < 200,
    'GET /tasks?page&limit response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  if (!paginationSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  queryTime.add(paginationQueryTime);
  responseTime.add(paginationResponse.timings.duration);

  // Test 8: Complex JOIN query (get tasks with project info)
  const projectTasksStartTime = Date.now();
  const projectTasksResponse = http.get(`${API_URL}/tasks?include=project`, { headers });
  const projectTasksQueryTime = Date.now() - projectTasksStartTime;
  
  const projectTasksSuccess = check(projectTasksResponse, {
    'GET /tasks?include=project status is 200': (r) => r.status === 200,
    'GET /tasks?include=project query time < 300ms': (r) => projectTasksQueryTime < 300,
    'GET /tasks?include=project response time < 600ms': (r) => r.timings.duration < 600,
  });
  
  if (!projectTasksSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  queryTime.add(projectTasksQueryTime);
  responseTime.add(projectTasksResponse.timings.duration);

  // Test 9: Bulk operations (create multiple tasks)
  const bulkTasks = Array.from({ length: 5 }, (_, i) => ({
    title: `Bulk Task ${i + 1} ${Date.now()}`,
    description: `Bulk task description ${i + 1}`,
    priority: 'low',
    status: 'todo',
  }));
  
  const bulkCreateStartTime = Date.now();
  const bulkCreateResponse = http.post(`${API_URL}/tasks/bulk`, JSON.stringify({ tasks: bulkTasks }), { headers });
  const bulkCreateQueryTime = Date.now() - bulkCreateStartTime;
  
  const bulkCreateSuccess = check(bulkCreateResponse, {
    'POST /tasks/bulk status is 201': (r) => r.status === 201,
    'POST /tasks/bulk query time < 500ms': (r) => bulkCreateQueryTime < 500,
    'POST /tasks/bulk response time < 1000ms': (r) => r.timings.duration < 1000,
  });
  
  if (!bulkCreateSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  queryTime.add(bulkCreateQueryTime);
  responseTime.add(bulkCreateResponse.timings.duration);

  // Test 10: Connection pool test (rapid sequential requests)
  const connectionStartTime = Date.now();
  const rapidRequests = [];
  for (let i = 0; i < 5; i++) {
    rapidRequests.push(http.get(`${API_URL}/tasks`, { headers }));
  }
  const connectionTime = Date.now() - connectionStartTime;
  
  const connectionSuccess = check(rapidRequests[0], {
    'Rapid requests status is 200': (r) => r.status === 200,
    'Connection pool handles rapid requests': (r) => connectionTime < 1000,
  });
  
  if (!connectionSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  connectionTime.add(connectionTime);
  responseTime.add(rapidRequests[0].timings.duration);

  // Random sleep between 0.5 and 2 seconds
  sleep(Math.random() * 1.5 + 0.5);
}

export function teardown(data) {
  // Cleanup: Delete test tasks if needed
  console.log('Database performance test completed');
}
