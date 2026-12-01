# ZeroBills Solar API Documentation & Reference

This document provides a comprehensive guide for all API endpoints implemented across the ZeroBills Solar platform (Backend and Frontend integration).

---

## 🌐 Server Configuration

- **Base URL (Local)**: `http://localhost:5174/api`
- **Frontend URL**: `http://localhost:5173`
- **Environment Variable**: `VITE_API_BASE_URL` (in frontend `.env`)
- **Default Authentication Scheme**: `Bearer <token>` inside `Authorization` header

---

## 📁 API Code Files

- **Frontend API Client**: [`frontend/src/services/api.js`](file:///e:/zerobill_solor/frontend/src/services/api.js) (and [`frontend/src/api.js`](file:///e:/zerobill_solor/frontend/src/api.js))
- **REST Client Test File**: [`backend/api.http`](file:///e:/zerobill_solor/backend/api.http)
- **Backend Server Entry**: [`backend/src/server.js`](file:///e:/zerobill_solor/backend/src/server.js)
- **Auth Routes**: [`backend/src/routes/authRoutes.js`](file:///e:/zerobill_solor/backend/src/routes/authRoutes.js)
- **User & Profile Routes**: [`backend/src/routes/userRoutes.js`](file:///e:/zerobill_solor/backend/src/routes/userRoutes.js)

---

## 📋 Endpoints Overview

| Category | Method | Endpoint | Description | Auth Required |
|---|---|---|---|---|
| **Health** | `GET` | `/health` | Server and DB connectivity status | No |
| **Auth** | `POST` | `/auth/otp/request` | Send 4-digit OTP via Twilio SMS or Email | No |
| **Auth** | `POST` | `/auth/otp/verify` | Verify OTP, authenticate & auto-register user | No |
| **Auth** | `POST` | `/auth/login` | Traditional password login | No |
| **Auth** | `POST` | `/auth/register` | Traditional password registration | No |
| **Auth** | `GET` | `/auth/me` | Fetch active user profile from token session | **Yes** |
| **Auth** | `POST` | `/auth/logout` | Revoke user session and invalidate token | **Yes** |
| **User** | `PUT` | `/users/profile` | Update user personal/company profile, role, etc. | **Yes** |
| **User** | `POST` | `/users/bank-account` | Save or update bank account details | **Yes** |
| **User** | `GET` | `/users/bank-account` | Fetch user's saved bank account details | **Yes** |
| **User** | `POST` | `/users/kyc` | Submit KYC compliance info & documents | **Yes** |

---

## 🔑 Authentication Endpoints

### 1. Request OTP
- **URL**: `POST /auth/otp/request`
- **Description**: Generates a 4-digit numeric OTP valid for 10 minutes, stores it in the database, and sends an SMS via Twilio (or email).
- **Request Body**:
```json
{
  "phoneNumber": "9876543210",
  "email": null,
  "purpose": "login"
}
```
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "OTP sent successfully.",
  "data": {
    "expiresInMinutes": 10,
    "smsDispatched": true,
    "devOtp": "1234"
  }
}
```

---

### 2. Verify OTP
- **URL**: `POST /auth/otp/verify`
- **Description**: Verifies the OTP. If the user does not exist, an account is automatically created. Returns a signed JWT token and user profile.
- **Request Body**:
```json
{
  "phoneNumber": "9876543210",
  "otpCode": "1234",
  "role": "customer",
  "profileType": "individual"
}
```
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Authentication successful.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5c...",
    "isNewUser": false,
    "isProfileCompleted": true,
    "user": {
      "id": 1,
      "phone_number": "9876543210",
      "email": null,
      "role": "customer",
      "profile_type": "individual",
      "full_name": "Rajesh Kumar",
      "company_name": null,
      "address": "42 Green Energy Park",
      "city": "Bengaluru",
      "state": "Karnataka",
      "pincode": "560001",
      "gst_number": null
    }
  }
}
```

---

### 3. Password Login
- **URL**: `POST /auth/login`
- **Request Body**:
```json
{
  "identifier": "rajesh@example.com",
  "password": "Password123!"
}
```

---

### 4. Password Registration
- **URL**: `POST /auth/register`
- **Request Body**:
```json
{
  "email": "rajesh@example.com",
  "phoneNumber": "9876543210",
  "password": "Password123!",
  "role": "customer",
  "profileType": "individual",
  "fullName": "Rajesh Kumar"
}
```

---

### 5. Get Current User Profile (`/auth/me`)
- **URL**: `GET /auth/me`
- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Profile retrieved successfully.",
  "data": {
    "user": {
      "id": 1,
      "phone_number": "9876543210",
      "email": "rajesh@example.com",
      "role": "customer",
      "profile_type": "individual",
      "full_name": "Rajesh Kumar"
    }
  }
}
```

---

### 6. Logout
- **URL**: `POST /auth/logout`
- **Headers**: `Authorization: Bearer <token>`
- **Description**: Deletes active session from `user_sessions` table.

---

## 👤 User & Onboarding Endpoints

### 1. Update Profile
- **URL**: `PUT /users/profile`
- **Headers**: `Authorization: Bearer <token>`
- **Request Body**:
```json
{
  "full_name": "Rajesh Kumar",
  "company_name": "SunPower Technologies Pvt Ltd",
  "contact_person": "Rajesh Kumar",
  "gst_number": "29ABCDE1234F1Z5",
  "pan_number": "ABCDE1234F",
  "address": "100 Solar Heights, Sector 5",
  "city": "Bengaluru",
  "state": "Karnataka",
  "pincode": "560045",
  "role": "vendor",
  "profile_type": "company"
}
```

---

### 2. Save Bank Account Details
- **URL**: `POST /users/bank-account`
- **Headers**: `Authorization: Bearer <token>`
- **Request Body**:
```json
{
  "bankAccountNumber": "12345678901234",
  "accountHolderName": "SunPower Technologies Pvt Ltd",
  "ifscCode": "HDFC0001234",
  "bankName": "HDFC Bank",
  "branchName": "Indiranagar Branch"
}
```

---

### 3. Get Bank Account Details
- **URL**: `GET /users/bank-account`
- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Bank account details retrieved.",
  "data": {
    "bankDetails": {
      "id": 1,
      "user_id": 1,
      "account_holder_name": "SunPower Technologies Pvt Ltd",
      "account_number": "12345678901234",
      "ifsc_code": "HDFC0001234",
      "bank_name": "HDFC Bank",
      "branch_name": "Indiranagar Branch"
    }
  }
}
```

---

### 4. Submit KYC Documents
- **URL**: `POST /users/kyc`
- **Headers**: `Authorization: Bearer <token>`
- **Request Body**:
```json
{
  "gst_number": "29ABCDE1234F1Z5",
  "pan_number": "ABCDE1234F",
  "avatar_url": "/uploads/logos/brand-logo.png",
  "certifications": ["ISO-9001", "MNRE Certified"],
  "work_photos": ["/uploads/work/site1.jpg"]
}
```

---

## 💻 How to Use in Frontend React Components

```javascript
import { authApi, userApi, tokenStorage } from './services/api'; // or from './api'

// 1. Request OTP
await authApi.requestOtp('9876543210');

// 2. Verify OTP
const res = await authApi.verifyOtp('9876543210', null, '1234');
console.log('Logged in user:', res.data.user);

// 3. Update User Profile
await userApi.updateProfile({
  full_name: 'Rajesh Kumar',
  city: 'Bengaluru'
});

// 4. Save Bank Details
await userApi.saveBankAccount({
  bankAccountNumber: '1234567890',
  accountHolderName: 'Rajesh Kumar',
  ifscCode: 'SBIN0001234',
  bankName: 'SBI'
});

// 5. Check if logged in
if (tokenStorage.isAuthenticated()) {
  console.log('User is logged in:', tokenStorage.getUser());
}
```
