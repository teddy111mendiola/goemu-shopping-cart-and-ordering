# CORS Quality Assurance Guide

## Overview

This QA guide provides comprehensive testing procedures for the CORS (Cross-Origin Resource Sharing) implementation in the GoEmu Shopping Cart application.

**Date Created:** February 12, 2026
**Test Version:** 1.0.0
**Related Documentation:** [CORS-IMPLEMENTATION.md](./CORS-IMPLEMENTATION.md)

---

## Table of Contents

1. [Pre-Test Setup](#pre-test-setup)
2. [Test Environments](#test-environments)
3. [Test Cases](#test-cases)
4. [Automated Testing](#automated-testing)
5. [Browser Testing](#browser-testing)
6. [Security Testing](#security-testing)
7. [Performance Testing](#performance-testing)
8. [Checklist](#checklist)

---

## Pre-Test Setup

### 1. Verify Installation

```bash
# Navigate to backend directory
cd apps/backend

# Check if CORS package is installed
npm list cors

# Expected output:
# @goemu/backend@0.1.0 c:\Emutel\workspace\goemu\apps\backend
# └── cors@2.8.6
```

### 2. Environment Configuration

Check that environment variables are set:

```bash
# Development (.env)
cat .env | grep CORS_ORIGIN
# Expected: CORS_ORIGIN="http://localhost:3000"

# Production (.env.production)
cat .env.production | grep CORS_ORIGIN
# Expected: CORS_ORIGIN="https://yourdomain.com"
```

### 3. Start Backend Server

```bash
cd apps/backend
npm run dev

# Expected output:
# Backend server running on http://localhost:3002
# API Documentation: http://localhost:3002/api-docs
```

### 4. Testing Tools Required

- [ ] Web Browser (Chrome, Firefox, Safari, Edge)
- [ ] Browser DevTools
- [ ] cURL (command line)
- [ ] Postman or similar API client (optional)
- [ ] Frontend application (if available)

---

## Test Environments

### Development Environment

| Component | URL | Notes |
|-----------|-----|-------|
| Frontend | `http://localhost:3000` | React/Vite dev server |
| Backend | `http://localhost:3002` | Express API server |
| CORS_ORIGIN | `http://localhost:3000` | Allowed origin |

### Staging Environment

| Component | URL | Notes |
|-----------|-----|-------|
| Frontend | `https://staging.yourdomain.com` | Staging frontend |
| Backend | `https://api-staging.yourdomain.com` | Staging API |
| CORS_ORIGIN | `https://staging.yourdomain.com` | Allowed origin |

### Production Environment

| Component | URL | Notes |
|-----------|-----|-------|
| Frontend | `https://yourdomain.com` | Production frontend |
| Backend | `https://api.yourdomain.com` | Production API |
| CORS_ORIGIN | `https://yourdomain.com` | Allowed origin |

---

## Test Cases

### Test Case 1: Valid CORS Request (Development)

**Objective:** Verify that requests from allowed origin are accepted

**Environment:** Development

**Steps:**

1. Open terminal and run:
```bash
curl -X GET http://localhost:3002/api/health \
  -H "Origin: http://localhost:3000" \
  -v
```

2. Check response headers

**Expected Results:**
```
< HTTP/1.1 200 OK
< Access-Control-Allow-Origin: http://localhost:3000
< Access-Control-Allow-Credentials: true
< Content-Type: application/json
```

**Pass Criteria:**
- ✅ Status code is 200
- ✅ `Access-Control-Allow-Origin` header is `http://localhost:3000`
- ✅ `Access-Control-Allow-Credentials` header is `true`

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

### Test Case 2: Blocked CORS Request (Invalid Origin)

**Objective:** Verify that requests from unauthorized origin are blocked

**Environment:** Production (or set CORS_ORIGIN to specific domain)

**Steps:**

1. Set production-like CORS origin:
```bash
# In .env
CORS_ORIGIN="https://production.com"
```

2. Restart server

3. Test with different origin:
```bash
curl -X GET http://localhost:3002/api/health \
  -H "Origin: http://malicious-site.com" \
  -v
```

**Expected Results:**
- Either no `Access-Control-Allow-Origin` header
- Or `Access-Control-Allow-Origin` header does NOT match the request origin

**Pass Criteria:**
- ✅ Response does not include `Access-Control-Allow-Origin: http://malicious-site.com`
- ✅ Browser would block this request (test in browser)

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

### Test Case 3: Preflight OPTIONS Request

**Objective:** Verify that preflight requests are handled correctly

**Environment:** Development

**Steps:**

1. Send OPTIONS preflight request:
```bash
curl -X OPTIONS http://localhost:3002/api/orders \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type" \
  -v
```

**Expected Results:**
```
< HTTP/1.1 204 No Content
< Access-Control-Allow-Origin: http://localhost:3000
< Access-Control-Allow-Methods: GET,POST,PUT,DELETE,OPTIONS
< Access-Control-Allow-Headers: Content-Type,Authorization
< Access-Control-Allow-Credentials: true
```

**Pass Criteria:**
- ✅ Status code is 204 (No Content)
- ✅ `Access-Control-Allow-Methods` includes POST
- ✅ `Access-Control-Allow-Headers` includes Content-Type
- ✅ `Access-Control-Allow-Origin` matches request origin

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

### Test Case 4: GET Request with Credentials

**Objective:** Verify that credentials are supported

**Environment:** Development

**Steps:**

1. Send GET request:
```bash
curl -X GET http://localhost:3002/api/health \
  -H "Origin: http://localhost:3000" \
  -H "Cookie: session=test123" \
  -v
```

**Expected Results:**
```
< Access-Control-Allow-Origin: http://localhost:3000
< Access-Control-Allow-Credentials: true
```

**Pass Criteria:**
- ✅ `Access-Control-Allow-Credentials: true` is present
- ✅ Cookies are accepted and processed

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

### Test Case 5: POST Request with JSON Body

**Objective:** Verify that POST requests with JSON are handled correctly

**Environment:** Development

**Steps:**

1. Send POST request:
```bash
curl -X POST http://localhost:3002/api/orders \
  -H "Origin: http://localhost:3000" \
  -H "Content-Type: application/json" \
  -d '{"productId": "test123", "quantity": 1}' \
  -v
```

**Expected Results:**
```
< HTTP/1.1 200 OK (or 201 Created)
< Access-Control-Allow-Origin: http://localhost:3000
< Access-Control-Allow-Credentials: true
```

**Pass Criteria:**
- ✅ Request is processed successfully
- ✅ CORS headers are present
- ✅ JSON body is parsed correctly

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

### Test Case 6: PUT Request

**Objective:** Verify that PUT method is allowed

**Environment:** Development

**Steps:**

1. Send PUT request:
```bash
curl -X PUT http://localhost:3002/api/orders/123 \
  -H "Origin: http://localhost:3000" \
  -H "Content-Type: application/json" \
  -d '{"status": "updated"}' \
  -v
```

**Expected Results:**
```
< Access-Control-Allow-Origin: http://localhost:3000
< Access-Control-Allow-Credentials: true
```

**Pass Criteria:**
- ✅ PUT request is processed
- ✅ CORS headers are present

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

### Test Case 7: DELETE Request

**Objective:** Verify that DELETE method is allowed

**Environment:** Development

**Steps:**

1. Send DELETE request:
```bash
curl -X DELETE http://localhost:3002/api/orders/123 \
  -H "Origin: http://localhost:3000" \
  -v
```

**Expected Results:**
```
< Access-Control-Allow-Origin: http://localhost:3000
< Access-Control-Allow-Credentials: true
```

**Pass Criteria:**
- ✅ DELETE request is processed
- ✅ CORS headers are present

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

### Test Case 8: Custom Headers (Authorization)

**Objective:** Verify that Authorization header is allowed

**Environment:** Development

**Steps:**

1. Send request with Authorization header:
```bash
curl -X GET http://localhost:3002/api/orders \
  -H "Origin: http://localhost:3000" \
  -H "Authorization: Bearer fake-token-123" \
  -v
```

**Expected Results:**
```
< Access-Control-Allow-Origin: http://localhost:3000
< Access-Control-Allow-Credentials: true
```

**Pass Criteria:**
- ✅ Request is processed
- ✅ Authorization header is accepted
- ✅ CORS headers are present

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

### Test Case 9: No Origin Header (Direct Access)

**Objective:** Verify behavior when no Origin header is present (e.g., Postman, direct browser navigation)

**Environment:** Development

**Steps:**

1. Send request without Origin header:
```bash
curl -X GET http://localhost:3002/api/health -v
```

**Expected Results:**
```
< HTTP/1.1 200 OK
```

**Pass Criteria:**
- ✅ Request is processed normally
- ✅ No CORS errors occur
- ✅ Response is returned

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

### Test Case 10: Production CORS Configuration

**Objective:** Verify that production environment has correct CORS settings

**Environment:** Production (or staging)

**Prerequisites:**
- Deploy to production/staging environment
- Set CORS_ORIGIN to production frontend URL

**Steps:**

1. Verify environment variable:
```bash
echo $CORS_ORIGIN
# Expected: https://yourdomain.com (NOT http://)
```

2. Test from production frontend:
```bash
curl -X GET https://api.yourdomain.com/api/health \
  -H "Origin: https://yourdomain.com" \
  -v
```

3. Test with invalid origin:
```bash
curl -X GET https://api.yourdomain.com/api/health \
  -H "Origin: https://malicious-site.com" \
  -v
```

**Expected Results:**

Valid origin:
```
< Access-Control-Allow-Origin: https://yourdomain.com
```

Invalid origin:
```
(No Access-Control-Allow-Origin header, or different value)
```

**Pass Criteria:**
- ✅ Valid production origin is allowed
- ✅ Invalid origins are blocked
- ✅ HTTPS is enforced
- ✅ No localhost origins are allowed

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

## Automated Testing

### Unit Test Example (Jest/Supertest)

Create a test file: `apps/backend/src/__tests__/cors.test.ts`

```typescript
import request from 'supertest';
import app from '../server';

describe('CORS Configuration', () => {
  const allowedOrigin = 'http://localhost:3000';
  const blockedOrigin = 'http://malicious-site.com';

  test('should allow requests from allowed origin', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', allowedOrigin);

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe(allowedOrigin);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  test('should handle preflight OPTIONS request', async () => {
    const response = await request(app)
      .options('/api/orders')
      .set('Origin', allowedOrigin)
      .set('Access-Control-Request-Method', 'POST');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-methods']).toContain('POST');
  });

  test('should allow Authorization header', async () => {
    const response = await request(app)
      .get('/api/orders')
      .set('Origin', allowedOrigin)
      .set('Authorization', 'Bearer test-token');

    expect(response.headers['access-control-allow-origin']).toBe(allowedOrigin);
  });

  test('should allow requests without Origin header', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
  });
});
```

**Run tests:**
```bash
cd apps/backend
npm test -- cors.test.ts
```

---

## Browser Testing

### Chrome DevTools Testing

**Steps:**

1. Open Chrome DevTools (F12)
2. Navigate to **Network** tab
3. Open your frontend application (`http://localhost:3000`)
4. Make a request to backend API
5. Click on the request in Network tab
6. Check **Headers** section

**Verify Response Headers:**
```
Access-Control-Allow-Origin: http://localhost:3000
Access-Control-Allow-Credentials: true
```

**Verify Request Headers:**
```
Origin: http://localhost:3000
```

### Console Testing

Open browser console and test fetch:

```javascript
// Test 1: Simple GET request
fetch('http://localhost:3002/api/health')
  .then(res => res.json())
  .then(data => console.log('✅ Success:', data))
  .catch(err => console.error('❌ Error:', err));

// Test 2: POST with JSON
fetch('http://localhost:3002/api/orders', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ productId: 'test', quantity: 1 }),
})
  .then(res => res.json())
  .then(data => console.log('✅ Success:', data))
  .catch(err => console.error('❌ Error:', err));

// Test 3: With credentials
fetch('http://localhost:3002/api/orders', {
  method: 'GET',
  credentials: 'include', // Important for cookies
})
  .then(res => res.json())
  .then(data => console.log('✅ Success:', data))
  .catch(err => console.error('❌ Error:', err));
```

### Cross-Browser Testing

Test CORS in multiple browsers:

- [ ] **Chrome** (Latest)
- [ ] **Firefox** (Latest)
- [ ] **Safari** (Latest)
- [ ] **Edge** (Latest)
- [ ] **Mobile Safari** (iOS)
- [ ] **Chrome Mobile** (Android)

**Expected:** All browsers should have consistent CORS behavior

---

## Security Testing

### Test Case: CORS Origin Bypass Attempts

**Objective:** Ensure CORS cannot be bypassed

**Attack Scenarios:**

#### 1. Null Origin Attack
```bash
curl -X GET http://localhost:3002/api/health \
  -H "Origin: null" \
  -v
```
**Expected:** Request should be blocked or not include CORS headers

#### 2. Origin Header Injection
```bash
curl -X GET http://localhost:3002/api/health \
  -H "Origin: http://localhost:3000.malicious.com" \
  -v
```
**Expected:** Request should be blocked

#### 3. Subdomain Variation
```bash
curl -X GET http://localhost:3002/api/health \
  -H "Origin: http://subdomain.localhost:3000" \
  -v
```
**Expected:** Request should be blocked (unless explicitly allowed)

#### 4. Port Variation
```bash
curl -X GET http://localhost:3002/api/health \
  -H "Origin: http://localhost:3001" \
  -v
```
**Expected:** Request should be blocked

#### 5. Protocol Variation (HTTP vs HTTPS)
```bash
# If production uses HTTPS
curl -X GET https://api.yourdomain.com/api/health \
  -H "Origin: http://yourdomain.com" \
  -v
```
**Expected:** Request should be blocked (protocol mismatch)

**Pass Criteria:**
- ✅ All bypass attempts fail
- ✅ Only exact origin match is allowed
- ✅ No CORS headers for invalid origins

---

## Performance Testing

### Test Case: CORS Overhead

**Objective:** Measure performance impact of CORS middleware

**Tools:** Apache Bench (ab) or similar

**Steps:**

1. Test without CORS (baseline):
```bash
ab -n 1000 -c 10 http://localhost:3002/api/health
```

2. Test with CORS:
```bash
ab -n 1000 -c 10 -H "Origin: http://localhost:3000" http://localhost:3002/api/health
```

**Metrics to Compare:**
- Requests per second
- Time per request (mean)
- Time per request (across all concurrent requests)

**Expected:**
- Minimal performance impact (< 5% overhead)
- CORS headers add negligible latency

**Status:** [ ] PASS [ ] FAIL

**Notes:**
_______________________________________

---

## Checklist

### Development Environment

- [ ] CORS package installed (`cors@^2.8.6`)
- [ ] TypeScript types installed (`@types/cors@^2.8.19`)
- [ ] `CORS_ORIGIN` set in `.env`
- [ ] Backend server starts without errors
- [ ] API accessible at `http://localhost:3002`
- [ ] Test Case 1: Valid CORS request (PASS)
- [ ] Test Case 2: Blocked CORS request (PASS)
- [ ] Test Case 3: Preflight OPTIONS (PASS)
- [ ] Test Case 4: Credentials support (PASS)
- [ ] Test Case 5: POST request (PASS)
- [ ] Test Case 6: PUT request (PASS)
- [ ] Test Case 7: DELETE request (PASS)
- [ ] Test Case 8: Authorization header (PASS)
- [ ] Test Case 9: No origin header (PASS)
- [ ] Browser testing in Chrome (PASS)
- [ ] Browser testing in Firefox (PASS)
- [ ] Console fetch tests (PASS)

### Production Environment

- [ ] `CORS_ORIGIN` set to production domain
- [ ] Production domain uses HTTPS
- [ ] No localhost origins allowed
- [ ] Test Case 10: Production CORS (PASS)
- [ ] Security bypass attempts blocked (PASS)
- [ ] Cross-browser testing complete (PASS)
- [ ] Performance impact acceptable (PASS)
- [ ] CORS errors logged and monitored
- [ ] Documentation updated
- [ ] QA sign-off received

---

## Test Results Summary

**Date Tested:** _______________
**Tested By:** _______________
**Environment:** [ ] Development [ ] Staging [ ] Production

| Test Case | Status | Notes |
|-----------|--------|-------|
| TC1: Valid CORS Request | [ ] PASS [ ] FAIL | |
| TC2: Blocked CORS Request | [ ] PASS [ ] FAIL | |
| TC3: Preflight OPTIONS | [ ] PASS [ ] FAIL | |
| TC4: Credentials | [ ] PASS [ ] FAIL | |
| TC5: POST Request | [ ] PASS [ ] FAIL | |
| TC6: PUT Request | [ ] PASS [ ] FAIL | |
| TC7: DELETE Request | [ ] PASS [ ] FAIL | |
| TC8: Authorization Header | [ ] PASS [ ] FAIL | |
| TC9: No Origin Header | [ ] PASS [ ] FAIL | |
| TC10: Production CORS | [ ] PASS [ ] FAIL | |
| Security Testing | [ ] PASS [ ] FAIL | |
| Performance Testing | [ ] PASS [ ] FAIL | |

**Overall Status:** [ ] APPROVED [ ] NEEDS WORK

**QA Notes:**
_______________________________________
_______________________________________
_______________________________________

**Sign-off:**

QA Engineer: _______________ Date: _______________
Developer: _______________ Date: _______________

---

## Known Issues

### Issue Tracker

| Issue # | Description | Severity | Status | Assigned To |
|---------|-------------|----------|--------|-------------|
| | | | | |

---

## Appendix

### Useful Commands

```bash
# Check CORS configuration
curl -X OPTIONS http://localhost:3002/api/health \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: GET" \
  -v

# View backend logs
cd apps/backend
npm run dev

# Test all HTTP methods
for method in GET POST PUT DELETE; do
  echo "Testing $method"
  curl -X $method http://localhost:3002/api/orders \
    -H "Origin: http://localhost:3000" \
    -v
done
```

### Browser Testing URLs

- **Development Frontend:** http://localhost:3000
- **Development Backend:** http://localhost:3002
- **API Documentation:** http://localhost:3002/api-docs
- **Health Check:** http://localhost:3002/api/health

---

**Last Updated:** February 12, 2026
**Document Version:** 1.0.0
**Next Review Date:** _______________
