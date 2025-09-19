import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
export let errorRate = new Rate('errors');
export let responseTime = new Trend('response_time');
export let pageLoadTime = new Trend('page_load_time');
export let resourceLoadTime = new Trend('resource_load_time');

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
    http_req_duration: ['p(95)<2000'], // 95% of requests must complete below 2000ms
    http_req_failed: ['rate<0.1'],     // Error rate must be below 10%
    errors: ['rate<0.1'],              // Custom error rate must be below 10%
    page_load_time: ['p(95)<3000'],    // 95% of page loads must be below 3000ms
  },
};

// Base URL
const BASE_URL = 'http://localhost:3000';
const API_URL = 'http://localhost:3001/api';

// Test data
const testUser = {
  email: 'perf-test@example.com',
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

  // Test 1: Load main page
  const startTime = Date.now();
  const mainPageResponse = http.get(BASE_URL);
  const mainPageLoadTime = Date.now() - startTime;
  
  const mainPageSuccess = check(mainPageResponse, {
    'Main page loads successfully': (r) => r.status === 200,
    'Main page load time < 2000ms': (r) => mainPageLoadTime < 2000,
    'Main page contains HTML': (r) => r.body.includes('<html'),
  });
  
  if (!mainPageSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  pageLoadTime.add(mainPageLoadTime);
  responseTime.add(mainPageResponse.timings.duration);

  // Test 2: Load static assets
  const staticAssets = [
    '/static/js/main.js',
    '/static/css/main.css',
    '/favicon.ico'
  ];
  
  for (const asset of staticAssets) {
    const assetStartTime = Date.now();
    const assetResponse = http.get(`${BASE_URL}${asset}`);
    const assetLoadTime = Date.now() - assetStartTime;
    
    const assetSuccess = check(assetResponse, {
      [`Asset ${asset} loads successfully`]: (r) => r.status === 200,
      [`Asset ${asset} load time < 1000ms`]: (r) => assetLoadTime < 1000,
    });
    
    if (!assetSuccess) {
      errorRate.add(1);
    } else {
      errorRate.add(0);
    }
    
    resourceLoadTime.add(assetLoadTime);
  }

  // Test 3: API calls for tasks page
  const tasksPageStartTime = Date.now();
  const tasksResponse = http.get(`${API_URL}/tasks`, { headers });
  const tasksPageLoadTime = Date.now() - tasksPageStartTime;
  
  const tasksSuccess = check(tasksResponse, {
    'Tasks API responds successfully': (r) => r.status === 200,
    'Tasks API response time < 500ms': (r) => r.timings.duration < 500,
    'Tasks page load time < 1000ms': (r) => tasksPageLoadTime < 1000,
  });
  
  if (!tasksSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  pageLoadTime.add(tasksPageLoadTime);
  responseTime.add(tasksResponse.timings.duration);

  // Test 4: API calls for dashboard
  const dashboardStartTime = Date.now();
  const dashboardResponse = http.get(`${API_URL}/tasks/stats`, { headers });
  const dashboardLoadTime = Date.now() - dashboardStartTime;
  
  const dashboardSuccess = check(dashboardResponse, {
    'Dashboard API responds successfully': (r) => r.status === 200,
    'Dashboard API response time < 500ms': (r) => r.timings.duration < 500,
    'Dashboard load time < 1000ms': (r) => dashboardLoadTime < 1000,
  });
  
  if (!dashboardSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  pageLoadTime.add(dashboardLoadTime);
  responseTime.add(dashboardResponse.timings.duration);

  // Test 5: Create a task via API
  const newTask = {
    title: `Performance Test Task ${Date.now()}`,
    description: 'This is a performance test task',
    priority: 'medium',
    status: 'todo',
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
  
  const createTaskStartTime = Date.now();
  const createTaskResponse = http.post(`${API_URL}/tasks`, JSON.stringify(newTask), { headers });
  const createTaskLoadTime = Date.now() - createTaskStartTime;
  
  const createTaskSuccess = check(createTaskResponse, {
    'Create task API responds successfully': (r) => r.status === 201,
    'Create task API response time < 500ms': (r) => r.timings.duration < 500,
    'Create task load time < 1000ms': (r) => createTaskLoadTime < 1000,
  });
  
  if (!createTaskSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  pageLoadTime.add(createTaskLoadTime);
  responseTime.add(createTaskResponse.timings.duration);

  // Test 6: Search functionality
  const searchStartTime = Date.now();
  const searchResponse = http.get(`${API_URL}/tasks?search=test`, { headers });
  const searchLoadTime = Date.now() - searchStartTime;
  
  const searchSuccess = check(searchResponse, {
    'Search API responds successfully': (r) => r.status === 200,
    'Search API response time < 500ms': (r) => r.timings.duration < 500,
    'Search load time < 1000ms': (r) => searchLoadTime < 1000,
  });
  
  if (!searchSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  pageLoadTime.add(searchLoadTime);
  responseTime.add(searchResponse.timings.duration);

  // Test 7: Filter functionality
  const filterStartTime = Date.now();
  const filterResponse = http.get(`${API_URL}/tasks?status=todo&priority=high`, { headers });
  const filterLoadTime = Date.now() - filterStartTime;
  
  const filterSuccess = check(filterResponse, {
    'Filter API responds successfully': (r) => r.status === 200,
    'Filter API response time < 500ms': (r) => r.timings.duration < 500,
    'Filter load time < 1000ms': (r) => filterLoadTime < 1000,
  });
  
  if (!filterSuccess) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
  
  pageLoadTime.add(filterLoadTime);
  responseTime.add(filterResponse.timings.duration);

  // Random sleep between 1 and 3 seconds
  sleep(Math.random() * 2 + 1);
}

export function teardown(data) {
  // Cleanup: Delete test tasks if needed
  console.log('Frontend performance test completed');
}


