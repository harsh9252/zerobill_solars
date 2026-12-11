# ZBE Marketplace - Complete API Reference

**Base URL:** `http://localhost:5000/api/v1`

**Response Format (all endpoints):**
```json
{
  "success": true,
  "data": {},
  "message": "OK",
  "errors": null
}
```

---

## Auth Module (`/auth`)

### 1. Send OTP
```
POST /auth/send-otp
Content-Type: application/json

Body:
{
  "phone": "9999900001"  // 10 digits, starts with 6-9
}

Response (200):
{
  "success": true,
  "data": {
    "resendInSeconds": 0
  },
  "message": "OTP sent",
  "errors": null
}

Errors:
- 400: Phone must be 10 digits starting with 6-9
- 429: Too many requests (rate limit: 10/min per IP)
- 400: Please wait {resendInSeconds} before resending (otp_resend_cooldown_seconds)

Notes:
- Dev mode: OTP "1111" (set DEV_FIXED_OTP in .env)
- OTP printed in server console
- Never return actual OTP in response
```

### 2. Verify OTP
```
POST /auth/verify-otp
Content-Type: application/json

Body:
{
  "phone": "9999900001",
  "otp": "1111"
}

Response (200):
{
  "success": true,
  "data": {
    "loginToken": "eyJhbGc...",  // JWT, 10 min, purpose: role_select
    "isNewUser": false,
    "roles": ["customer", "vendor"]
  },
  "message": "OTP verified",
  "errors": null
}

Errors:
- 400: No OTP found. Please request a new one
- 400: OTP has expired. Please request a new one
- 400: Maximum OTP attempts exceeded. Please request a new one
- 400: Invalid OTP. Please try again
- 403: Your account is {suspended/deactivated}

Notes:
- loginToken can ONLY call /select-role
- isNewUser: true if first login (no roles yet)
- roles: empty array for new users
- Resets phone cooldown on success
```

### 3. Select Role (New User / Signup)
```
POST /auth/select-role
Authorization: Bearer <loginToken>
Content-Type: application/json

Body:
{
  "role": "customer"  // or "vendor"
}

Response (200):
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGc...",      // JWT, 15 min, purpose: access
    "refreshToken": "60dfa6b3...",    // 48 bytes hex, 30 days
    "user": {
      "id": 2004,
      "phone": "9999900002",
      "fullName": null,
      "profileCompleted": 0
    },
    "activeRole": "customer",
    "nextStep": "create_profile"       // or "vendor_onboarding", "dashboard"
  },
  "message": "Role selected",
  "errors": null
}

Errors:
- 401: Not authenticated / invalid loginToken
- 400: Invalid role
- 403: User does not have this role (switch-role)

Notes:
- Inserts into user_roles if first-time signup
- Creates session with refresh token
- nextStep tells frontend what page to show:
  * "create_profile" - customer with profile_completed=0
  * "vendor_onboarding" - vendor with kyc_status != approved
  * "dashboard" - all other cases
```

### 4. Refresh Tokens
```
POST /auth/refresh
Content-Type: application/json

Body:
{
  "refreshToken": "60dfa6b3..."
}

Response (200):
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGc...",      // new, 15 min
    "refreshToken": "99359931..."     // new, 30 days
  },
  "message": "Tokens refreshed",
  "errors": null
}

Errors:
- 400: Refresh token is required
- 401: Refresh token not found or revoked
- 401: Refresh token expired
- 401: User not found or inactive

Notes:
- Revokes old session, creates new one
- Called by frontend when access token near expiry
- No auth header needed
```

### 5. Logout
```
POST /auth/logout
Authorization: Bearer <accessToken>
Content-Type: application/json

Response (200):
{
  "success": true,
  "data": null,
  "message": "Logged out",
  "errors": null
}

Errors:
- 401: Missing or invalid authorization header
- 401: Token expired / Invalid token

Notes:
- Revokes session in DB
- After logout, old accessToken + refreshToken won't work
```

### 6. Get Current User
```
GET /auth/me
Authorization: Bearer <accessToken>

Response (200):
{
  "success": true,
  "data": {
    "user": {
      "id": 2004,
      "phone": "9999900002",
      "email": null,
      "fullName": null,
      "accountType": "individual",   // or "company"
      "status": "active",             // or "suspended", "deactivated"
      "profileCompleted": 0
    },
    "roles": ["customer"],
    "activeRole": "customer"
  },
  "message": "User info retrieved",
  "errors": null
}

Errors:
- 401: Missing or invalid authorization header
- 401: Token expired / Invalid token
- 401: User not found

Notes:
- Best endpoint to check if user is logged in
- Called on app load
- Returns all roles user has
```

### 7. Switch Role
```
POST /auth/switch-role
Authorization: Bearer <accessToken>
Content-Type: application/json

Body:
{
  "role": "vendor"
}

Response (200):
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGc...",      // new, for vendor role
    "activeRole": "vendor"
  },
  "message": "Role switched",
  "errors": null
}

Errors:
- 401: Not authenticated
- 403: User does not have this role

Notes:
- Only if user already has the role
- Creates new session
- Old accessToken invalidated
```

### 8. Admin Login
```
POST /auth/admin/login
Content-Type: application/json

Body:
{
  "email": "admin@zbe.local",
  "password": "ChangeMe@123"
}

Response (200):
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGc...",      // JWT, 15 min
    "refreshToken": "99359931...",    // 48 bytes hex, 30 days
    "user": {
      "id": 1,
      "email": "admin@zbe.local",
      "fullName": "ZBE Super Admin"
    },
    "activeRole": "super_admin",
    "permissions": [
      "dashboard.view",
      "customers.manage",
      "vendors.kyc.review",
      "requirements.review",
      "bids.verify",
      "projects.manage",
      "payments.verify",
      "settlements.release",
      "issues.manage",
      "dlp.manage",
      "landbank.manage",
      "b2b.manage",
      "financing.manage",
      "ads.manage",
      "reports.view",
      "config.manage",
      "roles.manage",
      "audit.view"
    ]
  },
  "message": "Admin logged in",
  "errors": null
}

Errors:
- 401: Invalid credentials
- 403: Account is {suspended/deactivated}

Notes:
- Email + password (not phone OTP)
- Only for users with is_admin=1
- Returns all permissions for UI gating
- Use same /refresh, /logout, /me as customer/vendor
```

---

## Auth - Middleware & Helpers

### JWT Payload (Access Token)
```javascript
{
  "sub": 2004,              // user ID
  "role": "customer",       // active role
  "sid": 1,                 // session ID
  "iat": 1796380071,        // issued at
  "exp": 1796380971         // expires at
}
```

### Auth Header (all protected endpoints)
```
Authorization: Bearer eyJhbGc...
```

### Rate Limiting
- **Limit:** 10 requests/minute per IP
- **Applied to:** All `/auth/*` endpoints
- **Response:** 429 Too many requests

### OTP Settings (from `platform_settings` table)
| Setting | Default | Purpose |
|---------|---------|---------|
| `otp_length` | 4 | Digits in OTP |
| `otp_expiry_minutes` | 5 | Validity (minutes) |
| `otp_max_attempts` | 5 | Wrong attempts allowed |
| `otp_resend_cooldown_seconds` | 30 | Wait before resend |

---

## Demo Users (Pre-seeded)

### Customers
| Phone | Full Name | Status | Profile Complete |
|-------|-----------|--------|------------------|
| 9999900001 | Akash Sangwan | active | ✅ |

### Vendors
| Phone | Company | City | KYC Status |
|-------|---------|------|-----------|
| 9999900011 | SunGrid Power | Chandigarh | ✅ approved |
| 9999900012 | EcoPower Solutions | Chandigarh | ✅ approved |
| 9999900013 | GreenTech Solution | Mohali | ✅ approved |

### Admin
| Email | Password | Role | Permissions |
|-------|----------|------|-------------|
| admin@zbe.local | ChangeMe@123 | super_admin | All (18) |

---

## Common Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "data": null,
  "message": "Validation failed",
  "errors": [
    { "field": "phone", "message": "Phone must be 10 digits starting with 6-9" },
    { "field": "otp", "message": "OTP must be numeric" }
  ]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "data": null,
  "message": "Missing or invalid authorization header",
  "errors": null
}
```

### 403 Forbidden
```json
{
  "success": false,
  "data": null,
  "message": "Your account is suspended",
  "errors": null
}
```

### 429 Too Many Requests
```json
{
  "success": false,
  "data": null,
  "message": "Too many requests. Please try again later.",
  "errors": null
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "data": null,
  "message": "Internal server error",
  "errors": null
}
```

---

## Frontend Integration

### Login Flow
```
1. User enters phone → Send OTP (/send-otp)
2. User enters OTP → Verify (/verify-otp)
3. If new user → Select Role (/select-role) → store accessToken + refreshToken
4. If existing user with role → go to /select-role with loginToken
5. Store tokens in localStorage/sessionStorage
6. Use accessToken in all protected endpoints
```

### Session Management
```
1. On app load → GET /auth/me (check if logged in)
2. If token near expiry → POST /auth/refresh (get new pair)
3. On logout → POST /auth/logout
4. On timeout → delete tokens, redirect to login
```

### Redux / State Management
```javascript
// Store in auth slice:
{
  user: { id, phone, email, fullName, status, profileCompleted },
  roles: [],
  activeRole: "customer",
  tokens: {
    accessToken: "...",
    refreshToken: "..."
  },
  isLoading: false,
  error: null
}
```

---

## Development Notes

### DEV_FIXED_OTP
- Set in `.env`: `DEV_FIXED_OTP=1111`
- Only used if `NODE_ENV != production`
- Printed in server console: `[DEV SMS] OTP for +91-9999900001 (login): 1111`

### Password Reset / Phone Change
- Currently not implemented (Phase X)
- OTP purpose: `login` (used for auth), `reset`, `phone_change`, `completion`
- Schema ready, service needs implementation

### Test Endpoints
```bash
# Health check
curl http://localhost:5000/api/v1/health

# Send OTP
curl -X POST http://localhost:5000/api/v1/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phone":"9999900001"}'

# Verify OTP
curl -X POST http://localhost:5000/api/v1/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"phone":"9999900001","otp":"1111"}'

# Select role
curl -X POST http://localhost:5000/api/v1/auth/select-role \
  -H "Authorization: Bearer <loginToken>" \
  -H "Content-Type: application/json" \
  -d '{"role":"customer"}'

# Get me
curl http://localhost:5000/api/v1/auth/me \
  -H "Authorization: Bearer <accessToken>"

# Admin login
curl -X POST http://localhost:5000/api/v1/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@zbe.local","password":"ChangeMe@123"}'
```

---

## Future Endpoints (Phases 4-14)

### Phase 4: Admin Config
- GET/POST /admin/config/* - Platform settings
- POST /admin/users/* - User management
- POST /admin/roles/* - Role management

### Phase 5-7: Customer Profile, Vendors, Requirements
- POST /customer/profile - Create/update profile
- GET /vendor/profile - Vendor details
- POST /requirements - Create requirement

### Phase 8-10: Bidding, Projects, Payments
- POST /bids - Submit bid
- POST /projects/finalize - Award project
- POST /payments - Payment flows

### Phase 11-14: AMC, DLP, Financing, B2B
- GET /amc/plans - AMC options
- POST /dlp/claims - DLP issues
- POST /financing/applications - Loan requests
- POST /b2b/listings - B2B marketplace

---

## Schema References

### Users Table
```sql
users (
  id BIGINT PRIMARY KEY,
  phone CHAR(10) UNIQUE,
  email VARCHAR(190) UNIQUE,
  full_name VARCHAR(120),
  password_hash VARCHAR(100),    -- admin/partner only
  account_type ENUM('individual','company'),
  status ENUM('active','suspended','deactivated'),
  language CHAR(8),
  phone_verified_at DATETIME,
  profile_completed TINYINT,
  last_login_at DATETIME,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
)
```

### Sessions Table
```sql
sessions (
  id BIGINT PRIMARY KEY,
  user_id BIGINT,
  refresh_token_hash CHAR(64) UNIQUE,
  active_role VARCHAR(40),
  expires_at DATETIME,
  revoked_at DATETIME,
  created_at TIMESTAMP
)
```

### OTP Codes Table
```sql
otp_codes (
  id BIGINT PRIMARY KEY,
  phone CHAR(10),
  purpose ENUM('login','phone_change','reset','completion'),
  code_hash VARCHAR(100),
  expires_at DATETIME,
  attempts TINYINT,
  max_attempts TINYINT,
  consumed_at DATETIME,
  created_at TIMESTAMP
)
```

### Platform Settings Table
```sql
platform_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value VARCHAR(255),
  value_type VARCHAR(20),  -- 'number', 'string', 'json'
  group_name VARCHAR(60),
  description VARCHAR(255),
  is_public TINYINT
)
```

---

## Security Checklist

✅ All queries parameterized (no SQL injection)  
✅ OTP hashed with bcrypt (not plaintext)  
✅ Passwords hashed with bcrypt (admin only)  
✅ Refresh tokens hashed with SHA-256  
✅ JWT signed with HS256 (env.jwtSecret)  
✅ Sessions revoked on logout  
✅ Rate limiting per IP + phone cooldown  
✅ User status checked (suspended/deactivated blocked)  
✅ Timestamps validated (OTP expiry, session expiry)  
✅ No sensitive data in error messages  
✅ CORS restricted to frontend origin  
✅ Helmet security headers enabled  

---

## Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| Token expired | 15 min limit reached | Call /refresh with refreshToken |
| Session not found | Logout invalidated session | Re-login (new /verify-otp) |
| Rate limit hit | 10 requests/min exceeded | Wait 60 seconds |
| OTP not received | SMS provider issue (dev mode prints) | Check server console |
| DB connection failed | MySQL not running | Run `npm run db:setup` |
| Invalid token | Signature mismatch | Check JWT_SECRET in .env |

---

## Version
- **API Version:** v1
- **Backend:** Node 18+, Express, MySQL 8
- **Last Updated:** 2026-12-04
- **Phase:** 3 (Auth)
