import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
export let errorRate = new Rate('errors');
export let responseTime = new Trend('response_time');
export let pageLoadTime = new Trend('page_load_time');

// Test configuration
export let options = {
  stages: [
    { duration: '2m', target: 5 },  // Ramp up to 5 users
    { duration: '5m', target: 5 },  // Stay at 5 users
    { duration: '2m', target: 10 }, // Ramp up to 10 users
    { duration: '5m', target: 10 }, // Stay at 10 users
    { duration: '2m', target: 0 },  // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests must complete below 1000ms
    http_req_failed: ['rate<0.1'],     // Error rate must be below 10%
    errors: ['rate<0.1'],              // Custom error rate must be below 10%
    page_load_time: ['p(95)<2000'],    // 95% of page loads must complete below 2000ms
  },
};

// Base URL
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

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
  
  // Test 1: Load dashboard page
  let response = http.get(`${BASE_URL}/dashboard`, { headers });
  let success = check(response, {
    'dashboard page loads': (r) => r.status === 200,
    'dashboard response time < 1000ms': (r) => r.timings.duration < 1000,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  pageLoadTime.add(response.timings.duration);
  
  sleep(2);
  
  // Test 2: Load tasks page
  response = http.get(`${BASE_URL}/tasks`, { headers });
  success = check(response, {
    'tasks page loads': (r) => r.status === 200,
    'tasks response time < 1000ms': (r) => r.timings.duration < 1000,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  pageLoadTime.add(response.timings.duration);
  
  sleep(2);
  
  // Test 3: Load projects page
  response = http.get(`${BASE_URL}/projects`, { headers });
  success = check(response, {
    'projects page loads': (r) => r.status === 200,
    'projects response time < 1000ms': (r) => r.timings.duration < 1000,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  pageLoadTime.add(response.timings.duration);
  
  sleep(2);
  
  // Test 4: Load profile page
  response = http.get(`${BASE_URL}/profile`, { headers });
  success = check(response, {
    'profile page loads': (r) => r.status === 200,
    'profile response time < 1000ms': (r) => r.timings.duration < 1000,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  pageLoadTime.add(response.timings.duration);
  
  sleep(2);
  
  // Test 5: Load settings page
  response = http.get(`${BASE_URL}/settings`, { headers });
  success = check(response, {
    'settings page loads': (r) => r.status === 200,
    'settings response time < 1000ms': (r) => r.timings.duration < 1000,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  pageLoadTime.add(response.timings.duration);
  
  sleep(2);
  
  // Test 6: Load static assets
  const staticAssets = [
    '/static/css/main.css',
    '/static/js/main.js',
    '/static/media/logo.svg',
  ];
  
  for (let asset of staticAssets) {
    response = http.get(`${BASE_URL}${asset}`, { headers });
    success = check(response, {
      `static asset ${asset} loads`: (r) => r.status === 200,
      `static asset ${asset} response time < 500ms`: (r) => r.timings.duration < 500,
    });
    errorRate.add(!success);
    responseTime.add(response.timings.duration);
  }
  
  sleep(1);
  
  // Test 7: Test API endpoints
  response = http.get(`${BASE_URL}/api/tasks`, { headers });
  success = check(response, {
    'API tasks endpoint works': (r) => r.status === 200,
    'API tasks response time < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  
  sleep(1);
  
  // Test 8: Test search functionality
  response = http.get(`${BASE_URL}/api/tasks?search=test`, { headers });
  success = check(response, {
    'API search endpoint works': (r) => r.status === 200,
    'API search response time < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  
  sleep(1);
  
  // Test 9: Test pagination
  response = http.get(`${BASE_URL}/api/tasks?page=1&limit=10`, { headers });
  success = check(response, {
    'API pagination works': (r) => r.status === 200,
    'API pagination response time < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(!success);
  responseTime.add(response.timings.duration);
  
  sleep(1);
  
  // Test 10: Test filtering
  response = http.get(`${BASE_URL}/api/tasks?status=open`, { headers });
  success = check(response, {
    'API filtering works': (r) => r.status === 200,
    'API filtering response time < 500ms': (r) => r.timings.duration < 500,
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

