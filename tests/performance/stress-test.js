import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
export let errorRate = new Rate('errors');

// Stress test configuration
export let options = {
  stages: [
    { duration: '1m', target: 50 },  // Ramp up to 50 users
    { duration: '3m', target: 50 },  // Stay at 50 users
    { duration: '1m', target: 100 }, // Ramp up to 100 users
    { duration: '3m', target: 100 }, // Stay at 100 users
    { duration: '1m', target: 200 }, // Ramp up to 200 users
    { duration: '3m', target: 200 }, // Stay at 200 users
    { duration: '2m', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests must complete below 1000ms
    http_req_failed: ['rate<0.2'],     // Error rate must be below 20%
    errors: ['rate<0.2'],              // Custom error rate must be below 20%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';

// Test data
const testUsers = [
  { email: 'stress1@example.com', password: 'StressTest123!' },
  { email: 'stress2@example.com', password: 'StressTest123!' },
  { email: 'stress3@example.com', password: 'StressTest123!' },
  { email: 'stress4@example.com', password: 'StressTest123!' },
  { email: 'stress5@example.com', password: 'StressTest123!' },
];

const testTasks = [
  { title: 'Stress Test Task 1', description: 'Task 1', priority: 'high', status: 'open' },
  { title: 'Stress Test Task 2', description: 'Task 2', priority: 'medium', status: 'in_progress' },
  { title: 'Stress Test Task 3', description: 'Task 3', priority: 'low', status: 'complete' },
];

let authTokens = [];

export function setup() {
  // Register test users and get auth tokens
  for (let i = 0; i < testUsers.length; i++) {
    const user = testUsers[i];
    
    // Try to register
    const registerResponse = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify(user), {
      headers: { 'Content-Type': 'application/json' },
    });
    
    let authToken = '';
    if (registerResponse.status === 201) {
      authToken = registerResponse.json('data.accessToken');
    } else {
      // If registration fails, try to login
      const loginResponse = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify(user), {
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (loginResponse.status === 200) {
        authToken = loginResponse.json('data.accessToken');
      }
    }
    
    if (authToken) {
      authTokens.push(authToken);
    }
  }
  
  return { authTokens };
}

export default function(data) {
  // Select a random auth token
  const authToken = data.authTokens[Math.floor(Math.random() * data.authTokens.length)];
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${authToken}`,
  };

  // Randomly select a test scenario
  const scenario = Math.floor(Math.random() * 4);
  
  switch (scenario) {
    case 0:
      // Scenario 1: Heavy task creation
      for (let i = 0; i < 5; i++) {
        const task = testTasks[Math.floor(Math.random() * testTasks.length)];
        const response = http.post(`${BASE_URL}/api/tasks`, JSON.stringify(task), { headers });
        const success = check(response, {
          'create task status is 201': (r) => r.status === 201,
        });
        errorRate.add(!success);
      }
      break;
      
    case 1:
      // Scenario 2: Heavy task reading
      const getResponse = http.get(`${BASE_URL}/api/tasks`, { headers });
      const getSuccess = check(getResponse, {
        'get tasks status is 200': (r) => r.status === 200,
      });
      errorRate.add(!getSuccess);
      
      // Get task stats
      const statsResponse = http.get(`${BASE_URL}/api/tasks/stats`, { headers });
      const statsSuccess = check(statsResponse, {
        'get stats status is 200': (r) => r.status === 200,
      });
      errorRate.add(!statsSuccess);
      break;
      
    case 2:
      // Scenario 3: Search operations
      const searchQueries = ['test', 'task', 'stress', 'load', 'performance'];
      const query = searchQueries[Math.floor(Math.random() * searchQueries.length)];
      const searchResponse = http.get(`${BASE_URL}/api/tasks/search?query=${query}`, { headers });
      const searchSuccess = check(searchResponse, {
        'search tasks status is 200': (r) => r.status === 200,
      });
      errorRate.add(!searchSuccess);
      break;
      
    case 3:
      // Scenario 4: Mixed operations
      // Get tasks
      const tasksResponse = http.get(`${BASE_URL}/api/tasks`, { headers });
      const tasksSuccess = check(tasksResponse, {
        'get tasks status is 200': (r) => r.status === 200,
      });
      errorRate.add(!tasksSuccess);
      
      // Create a task
      const task = testTasks[Math.floor(Math.random() * testTasks.length)];
      const createResponse = http.post(`${BASE_URL}/api/tasks`, JSON.stringify(task), { headers });
      const createSuccess = check(createResponse, {
        'create task status is 201': (r) => r.status === 201,
      });
      errorRate.add(!createSuccess);
      
      // If task was created, update it
      if (createResponse.status === 201) {
        const taskId = createResponse.json('data.id');
        const updateData = { ...task, completed: true };
        const updateResponse = http.put(`${BASE_URL}/api/tasks/${taskId}`, JSON.stringify(updateData), { headers });
        const updateSuccess = check(updateResponse, {
          'update task status is 200': (r) => r.status === 200,
        });
        errorRate.add(!updateSuccess);
      }
      break;
  }

  sleep(0.1); // Short sleep between operations
}

export function teardown(data) {
  console.log('Stress test completed');
}
