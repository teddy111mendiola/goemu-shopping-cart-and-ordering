# QA Test Guide - Backend Splynx Authentication Integration

**Date:** February 17, 2026
**Feature:** Task 3.1 - Backend Splynx Authentication Integration
**Branch:** `feature/86d1yrfjb_Backend-Splynx-Authentication-Integration`
**Status:** ✅ Ready for QA Testing

---

## 📋 What Was Implemented

### Core Features
1. **Splynx-based Customer Authentication**
   - Three-tier architecture: Client → GoEmu Server → Splynx API
   - Session-based auth with httpOnly cookies (XSS protection)
   - Server-side token storage (tokens never exposed to client)
   - Automatic transparent token refresh (< 5 min before expiry)

2. **Authentication Endpoints**
   - `POST /api/auth/login` - Login with Splynx credentials
   - `GET /api/auth/me` - Get current user profile
   - `POST /api/auth/refresh` - Manual token refresh
   - `POST /api/auth/logout` - Logout and destroy session

3. **Customer Management Endpoints**
   - `POST /api/customers` - Create customer in Splynx
   - `GET /api/customers/:id` - Get customer by ID
   - `GET /api/customers/search` - Search customers

4. **Database Integration**
   - Customer records synced between Splynx and GoEmu database
   - Linked via `splynxId` field
   - Automatic find-or-create on login

5. **Developer Experience**
   - Unified `npm run dev:all` command to run Backend + Frontend + Prisma Studio
   - Comprehensive Swagger API documentation
   - TypeScript type safety improvements

---

## 🚀 Getting Started

### Prerequisites
- Docker Desktop running (for Redis)
- PostgreSQL running (port 5432)
- Node.js >= 18.0.0
- Environment variables configured in `.env`

### Start All Services
```bash
# Start Backend + Frontend + Prisma Studio in one command
npm run dev:all
```

This will start:
- 🔵 **Backend:** http://localhost:3002
- 🟣 **Frontend:** http://localhost:5173
- 🟢 **Prisma Studio:** http://localhost:5555

### API Documentation
- **Swagger UI:** http://localhost:3002/api-docs
- All endpoints documented with request/response examples

---

## 🧪 Test Scenarios

### Test 1: Login with Existing Splynx Customer

**Endpoint:** `POST /api/auth/login`

**Test Credentials:**
- Login: `goemu.testcustomer`
- Password: `Test123!@#`
- Splynx ID: `3213`

**Steps:**
1. Open Swagger UI: http://localhost:3002/api-docs
2. Navigate to "Authentication" section
3. Click on `POST /api/auth/login`
4. Click "Try it out"
5. Enter test credentials:
   ```json
   {
     "login": "goemu.testcustomer",
     "password": "Test123!@#"
   }
   ```
6. Click "Execute"

**Expected Result:**
- ✅ Status: `200 OK`
- ✅ Response includes:
  ```json
  {
    "success": true,
    "message": "Login successful",
    "customer": {
      "id": 3213,
      "login": "goemu.testcustomer",
      "email": "teddy.mendiola@emutel.com",
      "name": "Teddy Mendiola"
    }
  }
  ```
- ✅ Session cookie `goemu.sid` is set (visible in browser DevTools)
- ✅ Customer record created/updated in GoEmu database (check Prisma Studio)

**Common Issues:**
- ❌ 401 Error → Check credentials are correct in Splynx
- ❌ 503 Error → Splynx API is unreachable, check network/VPN

---

### Test 2: Get Current User Profile

**Endpoint:** `GET /api/auth/me`

**Prerequisites:**
- Must be logged in (Test 1 completed successfully)

**Steps:**
1. In Swagger UI, click on `GET /api/auth/me`
2. Click "Try it out"
3. Click "Execute"

**Expected Result:**
- ✅ Status: `200 OK`
- ✅ Response includes customer data:
  ```json
  {
    "success": true,
    "customer": {
      "id": 3213,
      "login": "goemu.testcustomer",
      "email": "teddy.mendiola@emutel.com",
      "name": "Teddy Mendiola",
      "splynxCustomerId": 3213,
      "goEmuCustomerId": "clxxx..."
    }
  }
  ```
- ✅ Request uses session cookie automatically

**Common Issues:**
- ❌ 401 Unauthorized → Session expired or not logged in, login again

---

### Test 3: Logout

**Endpoint:** `POST /api/auth/logout`

**Prerequisites:**
- Must be logged in

**Steps:**
1. In Swagger UI, click on `POST /api/auth/logout`
2. Click "Try it out"
3. Click "Execute"

**Expected Result:**
- ✅ Status: `200 OK`
- ✅ Response:
  ```json
  {
    "success": true,
    "message": "Logout successful"
  }
  ```
- ✅ Session cookie is cleared
- ✅ Tokens revoked in Splynx (best-effort)

**Verify Logout:**
1. Try calling `GET /api/auth/me` again
2. Should receive `401 Unauthorized`

---

### Test 4: Automatic Token Refresh (Advanced)

**Endpoint:** Any protected endpoint (e.g., `GET /api/auth/me`)

**Steps:**
1. Login normally
2. Wait 5+ minutes (or modify token expiry in code for testing)
3. Call `GET /api/auth/me` again

**Expected Result:**
- ✅ Token is automatically refreshed in the background
- ✅ Request succeeds without user intervention
- ✅ User experiences no interruption
- ✅ Backend logs show: `[Auth Middleware] 🔄 Token expiring soon, refreshing...`
- ✅ Backend logs show: `[Auth Middleware] ✅ Token refreshed successfully`

**Common Issues:**
- ❌ Token refresh fails → Session cleared, returns 401

---

### Test 5: Create Customer in Splynx (Admin Only)

**Endpoint:** `POST /api/customers`

**Steps:**
1. In Swagger UI, click on `POST /api/customers`
2. Click "Try it out"
3. Enter customer data:
   ```json
   {
     "login": "qa.test.customer",
     "password": "QATest123!",
     "name": "QA Test Customer",
     "email": "qatest@example.com",
     "phone": "0412345678",
     "street_1": "123 Test Street",
     "city": "Sydney",
     "zip_code": "2000",
     "status": "active"
   }
   ```
4. Click "Execute"

**Expected Result:**
- ✅ Status: `201 Created`
- ✅ Customer created in Splynx
- ✅ Customer synced to GoEmu database
- ✅ Response includes:
  ```json
  {
    "success": true,
    "message": "Customer created successfully",
    "customer": {
      "id": 3214,
      "login": "qa.test.customer",
      "email": "qatest@example.com",
      "name": "QA Test Customer",
      "status": "active"
    },
    "credentials": {
      "login": "qa.test.customer",
      "password": "QATest123!",
      "note": "Save these credentials - password cannot be retrieved later"
    }
  }
  ```

**Common Issues:**
- ❌ 409 Conflict → Customer with same login/email already exists
- ❌ 422 Validation Error → Check required fields

---

### Test 6: Database Synchronization

**Steps:**
1. Login with test customer (Test 1)
2. Open Prisma Studio: http://localhost:5555
3. Navigate to "Customer" table
4. Find customer by `splynxId = 3213`

**Expected Result:**
- ✅ Customer record exists in database
- ✅ Fields populated:
  - `id`: GoEmu customer ID (cuid)
  - `splynxId`: 3213
  - `companyName`: "Teddy Mendiola"
  - `phone`: Customer phone from Splynx
  - `createdAt`: Timestamp when first logged in
  - `updatedAt`: Last login timestamp

---

### Test 7: Invalid Credentials

**Endpoint:** `POST /api/auth/login`

**Steps:**
1. Try to login with wrong password:
   ```json
   {
     "login": "goemu.testcustomer",
     "password": "WrongPassword123"
   }
   ```

**Expected Result:**
- ✅ Status: `401 Unauthorized`
- ✅ Response:
  ```json
  {
    "error": "Authentication Failed",
    "message": "Invalid credentials"
  }
  ```
- ✅ No session created

---

### Test 8: Protected Route Without Authentication

**Endpoint:** `GET /api/auth/me`

**Steps:**
1. Ensure you're logged out (or use incognito browser)
2. Try to call `GET /api/auth/me` without logging in

**Expected Result:**
- ✅ Status: `401 Unauthorized`
- ✅ Response:
  ```json
  {
    "error": "Unauthorized",
    "message": "Not authenticated. Please login."
  }
  ```

---

## 🔍 Testing Checklist

### Authentication Flow
- [ ] Can login with valid Splynx credentials
- [ ] Receives session cookie after login
- [ ] Can access protected routes after login
- [ ] Session persists across requests
- [ ] Can get current user profile
- [ ] Can logout successfully
- [ ] Cannot access protected routes after logout
- [ ] Invalid credentials return 401 error

### Token Management
- [ ] Tokens stored server-side only (not exposed to client)
- [ ] Session cookie is httpOnly (check in browser DevTools)
- [ ] Session cookie is secure in production
- [ ] Tokens refresh automatically when expiring
- [ ] Manual refresh endpoint works
- [ ] Expired sessions return 401

### Database Synchronization
- [ ] Customer created in GoEmu DB on first login
- [ ] Customer linked via splynxId
- [ ] Customer data matches Splynx profile
- [ ] Customer record updates on subsequent logins

### Error Handling
- [ ] Invalid credentials return clear error messages
- [ ] Network errors handled gracefully
- [ ] Splynx API errors logged and handled
- [ ] Session errors handled properly

### API Documentation
- [ ] Swagger UI accessible at /api-docs
- [ ] All endpoints documented
- [ ] Request/response examples accurate
- [ ] Can test all endpoints via Swagger UI

---

## 🐛 Known Issues & Limitations

### Current Limitations
1. **No frontend UI yet** - Testing via Swagger UI only (Task 3.2 pending)
2. **Admin credentials required** - Some endpoints need API key/secret
3. **Single Redis instance** - No Redis clustering yet
4. **No rate limiting** - Should be added for production

### Future Enhancements (Not in Scope)
- Frontend login page (Task 3.2)
- Password reset flow
- Email verification
- Multi-factor authentication (MFA)
- OAuth/SSO integration
- Role-based access control (RBAC)

---

## 📊 Database Schema Changes

### Customer Model Updates
```prisma
model Customer {
  id          String   @id @default(cuid())
  userId      String?  @unique        // Made optional for Splynx customers
  user        User?    @relation(...) // Made optional

  companyName String?                 // Customer name from Splynx
  phone       String?                 // Phone from Splynx
  splynxId    Int?     @unique        // Link to Splynx customer

  // ... other fields
}
```

**Changes:**
- Made `userId` and `user` optional (Splynx customers don't need User account)
- Customer can be linked to Splynx via `splynxId`

---

## 🔐 Security Features

### Implemented
- ✅ httpOnly session cookies (prevents XSS attacks)
- ✅ Server-side token storage (tokens never sent to client)
- ✅ Secure cookies in production (HTTPS only)
- ✅ SameSite: 'lax' (CSRF protection)
- ✅ Password never logged or exposed
- ✅ Automatic token refresh (reduces exposure window)
- ✅ Session expiry (7 days)
- ✅ Token revocation on logout

### Recommendations for Production
- [ ] Enable HTTPS/SSL
- [ ] Add rate limiting (express-rate-limit)
- [ ] Add request validation (express-validator)
- [ ] Add CORS whitelist (restrict origins)
- [ ] Add session encryption
- [ ] Add audit logging
- [ ] Add IP whitelisting for admin endpoints

---

## 📝 Environment Variables Required

```env
# Session & Redis
SESSION_SECRET=your-super-secret-session-key-change-this-in-production
REDIS_URL=redis://localhost:6379

# Splynx API
SPLYNX_API_URL=https://emutel.splynx.app/api/2.0
SPLYNX_API_KEY=your-api-key
SPLYNX_API_SECRET=your-api-secret

# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/goemu_shopping

# Server
PORT=3002
NODE_ENV=development
```

---

## 🚨 Troubleshooting

### Issue: Cannot connect to Redis
**Error:** `Redis client error: ECONNREFUSED`

**Solution:**
```bash
# Start Redis with Docker
docker run -d --name redis-goemu -p 6379:6379 redis:alpine

# Or check if Redis is running
docker ps | grep redis
```

---

### Issue: Prisma Client out of sync
**Error:** `Prisma Client validation error`

**Solution:**
```bash
# Stop server
# Regenerate Prisma Client
npx prisma generate

# Restart server
npm run dev:all
```

---

### Issue: Port 3002 already in use
**Error:** `EADDRINUSE: address already in use :::3002`

**Solution:**
```bash
# Windows
netstat -ano | findstr :3002
taskkill /F /PID <process-id>

# Linux/Mac
lsof -ti:3002 | xargs kill -9
```

---

## 📞 Support

**Questions?** Contact the development team:
- Backend Lead: Check task documentation
- Review: `docs/CLICKUP_DETAILED_TASKS.md`
- Architecture: `docs/MODERN_ARCHITECTURE_PLAN.md`

---

## ✅ Sign-Off

**QA Tester:** ___________________
**Date:** ___________________
**Status:** [ ] Pass  [ ] Fail  [ ] Blocked

**Notes:**
_________________________________________________________
_________________________________________________________
_________________________________________________________
