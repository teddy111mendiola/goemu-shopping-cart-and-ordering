# CORS Implementation Documentation

## Overview

This document provides comprehensive documentation for the Cross-Origin Resource Sharing (CORS) implementation in the GoEmu Shopping Cart backend application.

**Date Implemented:** February 12, 2026
**Version:** 1.0.0
**Branch:** `feature/86d1y4cn2_Installed-CORS-Package`

---

## Table of Contents

1. [What is CORS?](#what-is-cors)
2. [Why We Implemented CORS](#why-we-implemented-cors)
3. [Implementation Details](#implementation-details)
4. [Configuration](#configuration)
5. [Security Considerations](#security-considerations)
6. [Troubleshooting](#troubleshooting)
7. [Testing](#testing)
8. [Future Enhancements](#future-enhancements)

---

## What is CORS?

**Cross-Origin Resource Sharing (CORS)** is a security mechanism implemented by web browsers to control which web applications can make requests to your API from different domains (origins).

### Key Concepts:

- **Origin:** Protocol + Domain + Port (e.g., `https://example.com:443`)
- **Same-Origin:** Requests from the same protocol, domain, and port
- **Cross-Origin:** Requests from different origins
- **Preflight Request:** Browser sends OPTIONS request to check if cross-origin request is allowed

### Why Browsers Block Cross-Origin Requests:

Without CORS, any website could make requests to your API and access user data, leading to security vulnerabilities like:
- Cross-Site Request Forgery (CSRF)
- Data theft
- Unauthorized access to APIs

---

## Why We Implemented CORS

### Problem Statement

Before CORS implementation:
- Frontend (running on `http://localhost:3000`) couldn't communicate with backend (`http://localhost:3002`)
- Production deployments would face similar issues with different domains
- All cross-origin requests were blocked by browsers
- API was not accessible from web applications

### Solution Benefits

✅ **Enables Frontend-Backend Communication:** Allows React frontend to make API requests
✅ **Production-Ready Security:** Configurable origins for different environments
✅ **Cookie Support:** Enables credential-based authentication
✅ **Flexible Configuration:** Easy to adjust for new domains or subdomains
✅ **Industry Standard:** Follows best practices for modern web applications

---

## Implementation Details

### 1. Package Installation

**Dependencies Added:**
```json
{
  "dependencies": {
    "cors": "^2.8.6"
  },
  "devDependencies": {
    "@types/cors": "^2.8.19"
  }
}
```

**Installation Command:**
```bash
cd apps/backend
npm install cors
npm install -D @types/cors
```

### 2. Environment Configuration

**File:** `apps/backend/src/config/env.ts`

Added CORS origin to environment interface:
```typescript
interface EnvConfig {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  databaseUrl: string;
  corsOrigin?: string;  // ← NEW: CORS configuration
  // ... other fields
}
```

Configuration loader:
```typescript
return {
  nodeEnv: required.NODE_ENV as 'development' | 'production' | 'test',
  port,
  databaseUrl: required.DATABASE_URL as string,
  corsOrigin: process.env.CORS_ORIGIN,  // ← NEW: Read from .env
  // ... other fields
};
```

### 3. CORS Middleware Integration

**File:** `apps/backend/src/server.ts`

```typescript
import cors from 'cors';

// CORS middleware - allows cross-origin requests from frontend
app.use(cors({
  origin: env.corsOrigin || (isDevelopment ? 'http://localhost:3000' : false),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
```

#### Configuration Breakdown:

| Option | Value | Description |
|--------|-------|-------------|
| `origin` | Dynamic | Allowed origin(s) - from env or defaults |
| `credentials` | `true` | Allow cookies and authorization headers |
| `methods` | Array | Allowed HTTP methods |
| `allowedHeaders` | Array | Allowed request headers |

#### Origin Logic:

```
IF corsOrigin is set in .env:
  → Use that value
ELSE IF development mode:
  → Default to 'http://localhost:3000'
ELSE (production without CORS_ORIGIN):
  → Block all origins (false)
```

### 4. Environment Files

#### Development: `.env`

```bash
# CORS Configuration
CORS_ORIGIN="http://localhost:3000"
```

#### Production: `.env.production`

```bash
# CORS Origin * - PRODUCTION (CRITICAL FOR SECURITY)
# Set this to your ACTUAL frontend domain
CORS_ORIGIN="https://yourdomain.com"
```

#### Template: `.env.example`

```bash
# CORS Origin (Optional but recommended for production)
# Allowed origin(s) for cross-origin requests
# Development: Defaults to http://localhost:3000 if not set
# Production: Set to your frontend domain (e.g., https://yourdomain.com)
CORS_ORIGIN="http://localhost:3000"
```

---

## Configuration

### Environment-Specific Settings

#### Local Development

**Frontend:** `http://localhost:3000` (React/Vite)
**Backend:** `http://localhost:3002` (Express)
**CORS_ORIGIN:** `http://localhost:3000`

```bash
# .env
CORS_ORIGIN="http://localhost:3000"
```

#### Staging Environment

**Frontend:** `https://staging.yourdomain.com`
**Backend:** `https://api-staging.yourdomain.com`
**CORS_ORIGIN:** `https://staging.yourdomain.com`

```bash
# .env.staging
CORS_ORIGIN="https://staging.yourdomain.com"
```

#### Production Environment

**Frontend:** `https://yourdomain.com`
**Backend:** `https://api.yourdomain.com`
**CORS_ORIGIN:** `https://yourdomain.com`

```bash
# .env.production
CORS_ORIGIN="https://yourdomain.com"
```

### Multiple Origins Configuration

If you need to allow multiple origins (e.g., main domain + admin subdomain), modify `server.ts`:

```typescript
app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = [
      'https://yourdomain.com',
      'https://admin.yourdomain.com',
      'https://app.yourdomain.com'
    ];

    // Allow requests with no origin (mobile apps, Postman)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
```

---

## Security Considerations

### ✅ Best Practices Implemented

1. **Explicit Origin Control**
   - Never use `origin: '*'` in production
   - Always specify exact domains
   - Reject unknown origins

2. **Credential Support**
   - `credentials: true` allows cookies
   - Required for session-based auth
   - Only use with trusted origins

3. **Method Whitelisting**
   - Only allow necessary HTTP methods
   - Prevents abuse of uncommon methods
   - Current: GET, POST, PUT, DELETE, OPTIONS

4. **Header Restrictions**
   - Only allow required headers
   - Prevents injection attacks
   - Current: Content-Type, Authorization

### 🔒 Production Security Checklist

Before deploying to production:

- [ ] Set `CORS_ORIGIN` to actual frontend domain
- [ ] Use HTTPS for both frontend and backend
- [ ] Never use wildcard (`*`) origins
- [ ] Test CORS with actual production URLs
- [ ] Review and minimize allowed methods
- [ ] Review and minimize allowed headers
- [ ] Enable rate limiting
- [ ] Implement proper authentication
- [ ] Add security headers (helmet.js)
- [ ] Monitor CORS errors in logs

### ⚠️ Common Security Pitfalls to Avoid

| ❌ DON'T | ✅ DO |
|---------|-------|
| `origin: '*'` | `origin: 'https://yourdomain.com'` |
| `origin: true` | Use specific origins |
| `credentials: true` with `origin: '*'` | Not allowed by browsers |
| Hardcode origins in code | Use environment variables |
| Allow all HTTP methods | Whitelist only needed methods |

---

## Troubleshooting

### Common CORS Errors

#### 1. "No 'Access-Control-Allow-Origin' header is present"

**Error:**
```
Access to fetch at 'http://localhost:3002/api/health' from origin
'http://localhost:3000' has been blocked by CORS policy
```

**Causes:**
- CORS middleware not installed
- CORS_ORIGIN not set correctly
- Backend not running

**Solutions:**
```bash
# Check if CORS is installed
cd apps/backend && npm list cors

# Verify environment variable
echo $CORS_ORIGIN  # Linux/Mac
echo %CORS_ORIGIN%  # Windows

# Restart backend server
npm run dev
```

#### 2. "Credential is not supported if the CORS header 'Access-Control-Allow-Origin' is '*'"

**Cause:**
Using `credentials: true` with wildcard origin

**Solution:**
Set specific origin in `.env`:
```bash
CORS_ORIGIN="http://localhost:3000"
```

#### 3. "Method X is not allowed by Access-Control-Allow-Methods"

**Cause:**
Making a request with HTTP method not in allowed list

**Solution:**
Add the method to `server.ts`:
```typescript
methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']
```

#### 4. CORS Working Locally but Not in Production

**Causes:**
- CORS_ORIGIN not set in production environment
- Using HTTP instead of HTTPS
- Domain mismatch

**Solutions:**
```bash
# Check production environment variable
echo $CORS_ORIGIN

# Verify it matches your frontend domain exactly
# ✅ Correct: https://yourdomain.com
# ❌ Wrong: http://yourdomain.com (missing 's')
# ❌ Wrong: https://yourdomain.com/ (trailing slash)
```

### Debugging CORS Issues

#### Enable CORS Logging

Add debug logging to `server.ts`:

```typescript
app.use(cors({
  origin: (origin, callback) => {
    console.log('CORS Request from origin:', origin);
    const allowed = env.corsOrigin || (isDevelopment ? 'http://localhost:3000' : false);
    console.log('Allowed origin:', allowed);
    callback(null, allowed);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
```

#### Browser DevTools Inspection

1. Open Browser DevTools (F12)
2. Go to Network tab
3. Make a request
4. Check the request headers:
   - `Origin: http://localhost:3000`
5. Check the response headers:
   - `Access-Control-Allow-Origin: http://localhost:3000`
   - `Access-Control-Allow-Credentials: true`

#### Test with cURL

```bash
# Test OPTIONS preflight request
curl -X OPTIONS http://localhost:3002/api/health \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: GET" \
  -v

# Test actual GET request
curl -X GET http://localhost:3002/api/health \
  -H "Origin: http://localhost:3000" \
  -v
```

---

## Testing

See [CORS-QA-GUIDE.md](./CORS-QA-GUIDE.md) for comprehensive testing procedures.

### Quick Smoke Test

```bash
# 1. Start backend
cd apps/backend
npm run dev

# 2. Test CORS with curl
curl -X GET http://localhost:3002/api/health \
  -H "Origin: http://localhost:3000" \
  -v

# Expected headers in response:
# Access-Control-Allow-Origin: http://localhost:3000
# Access-Control-Allow-Credentials: true
```

---

## Future Enhancements

### Planned Improvements

1. **Dynamic Origin Validation**
   - Support for regex patterns
   - Subdomain wildcards (e.g., `*.yourdomain.com`)
   - Environment-based origin lists

2. **Enhanced Security**
   - Integration with helmet.js for security headers
   - CSP (Content Security Policy) configuration
   - Rate limiting per origin

3. **Monitoring & Analytics**
   - Log blocked CORS requests
   - Track origin statistics
   - Alert on suspicious patterns

4. **Developer Experience**
   - CORS configuration validator
   - Better error messages
   - Development mode relaxed settings

### Potential Configurations

#### Subdomain Wildcard Support

```typescript
origin: (origin, callback) => {
  const allowedPattern = /^https:\/\/([a-z0-9-]+\.)?yourdomain\.com$/;
  if (!origin || allowedPattern.test(origin)) {
    callback(null, true);
  } else {
    callback(new Error('Not allowed by CORS'));
  }
},
```

#### Environment-Based Multiple Origins

```typescript
const allowedOrigins = env.nodeEnv === 'development'
  ? ['http://localhost:3000', 'http://localhost:3001']
  : env.corsOrigin?.split(',') || [];
```

---

## References

### Documentation
- [MDN CORS Documentation](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [Express CORS Middleware](https://expressjs.com/en/resources/middleware/cors.html)
- [CORS npm package](https://www.npmjs.com/package/cors)

### Related Files
- `apps/backend/src/server.ts` - CORS middleware configuration
- `apps/backend/src/config/env.ts` - Environment configuration
- `.env` - Development environment variables
- `.env.production` - Production environment template
- `.env.example` - Environment variable documentation

### Related Commits
- `8f52dd1` - feat: implement production-ready CORS middleware with environment configuration

---

## Support

For issues or questions about CORS configuration:

1. Check the [Troubleshooting](#troubleshooting) section
2. Review the [QA Guide](./CORS-QA-GUIDE.md)
3. Consult browser DevTools Network tab
4. Contact the development team

---

**Last Updated:** February 12, 2026
**Maintained By:** GoEmu Development Team
**Document Version:** 1.0.0
