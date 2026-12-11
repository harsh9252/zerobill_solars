# Solar Platform - Complete API Documentation

**Base URL:** `http://localhost:3000/api/v1`

**Version:** 1.0  
**Last Updated:** December 8, 2026

---

## Table of Contents

1. [Authentication & Authorization](#1-authentication--authorization)
2. [Customer APIs](#2-customer-apis)
3. [Vendor APIs](#3-vendor-apis)
4. [Requirements APIs](#4-requirements-apis)
5. [Bidding APIs](#5-bidding-apis)
6. [Projects APIs](#6-projects-apis)
7. [Chat APIs](#7-chat-apis)
8. [Payments APIs](#8-payments-apis)
9. [Completion APIs](#9-completion-apis)
10. [Reviews APIs](#10-reviews-apis)
11. [Issues & Support APIs](#11-issues--support-apis)
12. [DLP (Defect Liability Period) APIs](#12-dlp-defect-liability-period-apis)
13. [AMC (Annual Maintenance Contract) APIs](#13-amc-annual-maintenance-contract-apis)
14. [B2B (Business to Business) APIs](#14-b2b-business-to-business-apis)
15. [Admin APIs](#15-admin-apis)
16. [Config & Public APIs](#16-config--public-apis)
17. [Reports APIs](#17-reports-apis)
18. [Notifications APIs](#18-notifications-apis)
19. [Ads Management APIs](#19-ads-management-apis)
20. [File Management APIs](#20-file-management-apis)

---

## Common Headers

```
Authorization: Bearer <access_token>
Content-Type: application/json
```

## Common Response Format

**Success Response:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

**Error Response:**
```json
{
  "success": false,
  "message": "Error description",
  "errors": [ ... ]
}
```

---

## 1. Authentication & Authorization

**Base Path:** `/api/v1/auth`

### 1.1 Send OTP
**POST** `/send-otp`

Send OTP to phone number for login/registration.

**Request Body:**
```json
{
  "phone": "+919876543210"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "data": {
    "otpId": "uuid",
    "expiresIn": 300
  }
}
```

---

### 1.2 Verify OTP
**POST** `/verify-otp`

Verify OTP and get login token.

**Request Body:**
```json
{
  "phone": "+919876543210",
  "otp": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP verified",
  "data": {
    "loginToken": "jwt_token",
    "isNewUser": true,
    "hasRoles": false
  }
}
```

---

### 1.3 Select Role
**POST** `/select-role`  
**Auth Required:** Yes (loginToken)

Select user role after OTP verification.

**Request Body:**
```json
{
  "role": "customer"  // or "vendor"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Role selected",
  "data": {
    "accessToken": "jwt_token",
    "refreshToken": "jwt_token",
    "user": {
      "id": 1,
      "phone": "+919876543210",
      "role": "customer"
    }
  }
}
```

---

### 1.4 Refresh Token
**POST** `/refresh`

Refresh access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "jwt_token"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "new_jwt_token"
  }
}
```

---

### 1.5 Logout
**POST** `/logout`  
**Auth Required:** Yes

Logout user and invalidate tokens.

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### 1.6 Get Current User
**GET** `/me`  
**Auth Required:** Yes

Get current authenticated user information.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "phone": "+919876543210",
    "email": "user@example.com",
    "role": "customer",
    "profileComplete": true
  }
}
```

---

### 1.7 Switch Role
**POST** `/switch-role`  
**Auth Required:** Yes

Switch between customer and vendor roles (if user has both).

**Request Body:**
```json
{
  "role": "vendor"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "new_jwt_token"
  }
}
```

---

### 1.8 Admin Login
**POST** `/admin/login`

Admin login with email and password.

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "jwt_token",
    "refreshToken": "jwt_token",
    "admin": {
      "id": 1,
      "email": "admin@example.com",
      "name": "Admin User",
      "permissions": ["vendors.kyc.review", "requirements.review"]
    }
  }
}
```

---

## 2. Customer APIs

**Base Path:** `/api/v1/customer`  
**Auth Required:** Yes (Customer role)

### 2.1 Set Profile Type
**PUT** `/profile/type`

Set customer profile type (individual/business).

**Request Body:**
```json
{
  "profileType": "individual"  // or "business"
}
```

---

### 2.2 Update Profile
**PUT** `/profile`

Update customer profile information.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "dateOfBirth": "1990-01-01",
  "gender": "male",
  "companyName": "ABC Pvt Ltd",
  "gstin": "27AABCU9603R1ZM"
}
```

---

### 2.3 Get Profile
**GET** `/profile`

Get customer profile details.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "phone": "+919876543210",
    "email": "john@example.com",
    "name": "John Doe",
    "profileType": "individual",
    "avatarUrl": "https://...",
    "dateOfBirth": "1990-01-01",
    "gender": "male"
  }
}
```

---

### 2.4 Upload Avatar
**POST** `/profile/avatar`  
**Content-Type:** `multipart/form-data`

Upload profile avatar image.

**Form Data:**
- `avatar`: Image file (max 2MB)

**Response:**
```json
{
  "success": true,
  "data": {
    "avatarUrl": "https://..."
  }
}
```

---

### 2.5 Change Phone Number
**PATCH** `/profile/phone`

Request phone number change (sends OTP to new number).

**Request Body:**
```json
{
  "newPhone": "+919999999999"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent to new number"
}
```

---

### 2.6 Confirm Phone Change
**POST** `/profile/phone/confirm`

Confirm phone number change with OTP.

**Request Body:**
```json
{
  "newPhone": "+919999999999",
  "otp": "123456"
}
```

---

### 2.7 Change Email
**PATCH** `/profile/email`

Change email address.

**Request Body:**
```json
{
  "email": "newemail@example.com"
}
```

---

### 2.8 Address Management

#### 2.8.1 Create Address
**POST** `/addresses`

**Request Body:**
```json
{
  "label": "Home",
  "addressLine1": "123 Main St",
  "addressLine2": "Apt 4B",
  "landmark": "Near City Hospital",
  "city": "Mumbai",
  "state": "Maharashtra",
  "pincode": "400001",
  "isPrimary": true
}
```

#### 2.8.2 List Addresses
**GET** `/addresses`

#### 2.8.3 Update Address
**PUT** `/addresses/:id`

#### 2.8.4 Delete Address
**DELETE** `/addresses/:id`

---

### 2.9 Notification Preferences
**GET** `/notification-preferences`  
**PUT** `/notification-preferences`

**Request Body:**
```json
{
  "emailNotifications": true,
  "smsNotifications": true,
  "pushNotifications": false
}
```

---

### 2.10 Set Language
**PUT** `/language`

**Request Body:**
```json
{
  "language": "hi"  // en, hi, mr, etc.
}
```

---

### 2.11 Account Management

#### 2.11.1 Deactivate Account
**POST** `/account/deactivate`

#### 2.11.2 Delete Account
**DELETE** `/account`

---

### 2.12 Dashboard Summary
**GET** `/dashboard-summary`

Get customer dashboard summary.

**Response:**
```json
{
  "success": true,
  "data": {
    "activeRequirements": 5,
    "activeProjects": 2,
    "pendingPayments": 150000,
    "completedProjects": 8
  }
}
```

---

## 3. Vendor APIs

**Base Path:** `/api/v1/vendor`  
**Auth Required:** Yes (Vendor role)

### 3.1 Onboarding & Profile

#### 3.1.1 Update Business Type
**PUT** `/business-type`

**Request Body:**
```json
{
  "businessType": "company"  // individual, proprietorship, partnership, company
}
```

#### 3.1.2 Update Company Details
**PUT** `/company`

**Request Body:**
```json
{
  "companyName": "Solar Solutions Pvt Ltd",
  "gstin": "27AABCU9603R1ZM",
  "pan": "AABCU9603R",
  "registrationNumber": "U12345KA2020PTC123456",
  "yearEstablished": 2010,
  "website": "https://example.com",
  "about": "Leading solar installation company..."
}
```

#### 3.1.3 Update Bank Details
**PUT** `/bank`

**Request Body:**
```json
{
  "accountHolderName": "Solar Solutions Pvt Ltd",
  "accountNumber": "1234567890",
  "ifscCode": "HDFC0001234",
  "bankName": "HDFC Bank",
  "branchName": "Mumbai Branch"
}
```

---

### 3.2 Bank Accounts Management

#### 3.2.1 List Bank Accounts
**GET** `/bank-accounts`

#### 3.2.2 Add Bank Account
**POST** `/bank-accounts`

#### 3.2.3 Edit Bank Account
**PUT** `/bank-accounts/:id`

#### 3.2.4 Set Primary Bank Account
**PATCH** `/bank-accounts/:id/primary`

#### 3.2.5 Delete Bank Account
**DELETE** `/bank-accounts/:id`

---

### 3.3 KYC Documents

#### 3.3.1 Upload KYC Document
**POST** `/kyc/documents`  
**Content-Type:** `multipart/form-data`

**Form Data:**
- `file`: Document file (max 10MB)
- `documentType`: "pan", "aadhaar", "gstin", "incorporation", "address_proof", etc.

#### 3.3.2 Delete KYC Document
**DELETE** `/kyc/documents/:id`

#### 3.3.3 Submit KYC for Review
**POST** `/kyc/submit`

Submits all uploaded KYC documents for admin review.

---

### 3.4 Vendor Status & Profile

#### 3.4.1 Get Vendor Status
**GET** `/status`

**Response:**
```json
{
  "success": true,
  "data": {
    "kycStatus": "approved",  // pending, submitted, approved, rejected
    "profileCompletion": 85,
    "suspensionStatus": null,
    "canBid": true
  }
}
```

#### 3.4.2 Get Profile
**GET** `/profile`

#### 3.4.3 Update Profile
**PUT** `/profile`

**Request Body:**
```json
{
  "contactPerson": "John Doe",
  "email": "contact@example.com",
  "officeAddress": "123 Business Park",
  "city": "Mumbai",
  "state": "Maharashtra",
  "pincode": "400001",
  "phone2": "+919999999999"
}
```

---

### 3.5 Service Areas

#### 3.5.1 Get Service Areas
**GET** `/service-areas`

#### 3.5.2 Update Service Areas
**PUT** `/service-areas`

**Request Body:**
```json
{
  "serviceAreas": [
    {
      "state": "Maharashtra",
      "cities": ["Mumbai", "Pune", "Nagpur"]
    }
  ]
}
```

---

### 3.6 Brands Management

#### 3.6.1 Get Brands
**GET** `/brands`

#### 3.6.2 Update Brands
**PUT** `/brands`

**Request Body:**
```json
{
  "brands": [
    {
      "category": "solar_panel",
      "brandNames": ["Tata Solar", "Adani Solar"]
    },
    {
      "category": "inverter",
      "brandNames": ["Luminous", "Microtek"]
    }
  ]
}
```

---

### 3.7 Saved Opportunities

#### 3.7.1 Get Saved Opportunities
**GET** `/saved-opportunities`

#### 3.7.2 Save Opportunity
**POST** `/saved-opportunities/:requirementId`

#### 3.7.3 Unsave Opportunity
**DELETE** `/saved-opportunities/:requirementId`

---

### 3.8 Revenue & Financial

#### 3.8.1 Get Revenue Summary
**GET** `/revenue`

**Response:**
```json
{
  "success": true,
  "data": {
    "totalRevenue": 5000000,
    "pendingSettlements": 500000,
    "completedProjects": 25,
    "averageProjectValue": 200000
  }
}
```

---

### 3.9 Disputes

#### 3.9.1 Get Disputes
**GET** `/disputes`

#### 3.9.2 Resolve Dispute
**POST** `/disputes/:id/resolve`

---

### 3.10 DLP Requests

#### 3.10.1 Get DLP Requests
**GET** `/dlp-requests`

#### 3.10.2 Review DLP Request
**PATCH** `/dlp-requests/:id/review`

#### 3.10.3 Resolve DLP Request
**POST** `/dlp-requests/:id/resolve`  
**Content-Type:** `multipart/form-data`

---

### 3.11 Reviews

#### 3.11.1 Get Vendor Reviews
**GET** `/reviews`

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)
- `rating`: Filter by rating (1-5)

---

### 3.12 Language & Support

#### 3.12.1 Update Language
**PUT** `/language`

#### 3.12.2 Get Support Tickets
**GET** `/support-tickets`

#### 3.12.3 Create Support Ticket
**POST** `/support-tickets`

---

### 3.13 Dashboard Summary
**GET** `/dashboard-summary`

**Response:**
```json
{
  "success": true,
  "data": {
    "activeOpportunities": 15,
    "activeBids": 8,
    "activeProjects": 4,
    "pendingSettlements": 350000,
    "averageRating": 4.5,
    "totalReviews": 42
  }
}
```

---

## 4. Requirements APIs

**Base Path:** `/api/v1/requirements`

### 4.1 Customer Requirements

#### 4.1.1 Create Requirement
**POST** `/`  
**Auth Required:** Yes (Customer)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
categoryId: 1
projectType: residential
systemCapacity: 5
roofType: flat
address: {...}
electricityBills[]: file1
electricityBills[]: file2
photos[]: photo1
photos[]: photo2
description: "Need 5kW solar system..."
```

**Response:**
```json
{
  "success": true,
  "message": "Requirement created successfully",
  "data": {
    "id": 123,
    "status": "draft",
    "customerName": "John Doe"
  }
}
```

---

#### 4.1.2 List My Requirements
**GET** `/`  
**Auth Required:** Yes (Customer)

**Query Parameters:**
- `status`: draft, submitted, under_review, approved, bidding_open, etc.
- `page`: Page number
- `limit`: Items per page

**Response:**
```json
{
  "success": true,
  "data": {
    "requirements": [
      {
        "id": 123,
        "categoryName": "Solar Rooftop",
        "status": "bidding_open",
        "systemCapacity": 5,
        "createdAt": "2026-12-01T10:00:00Z",
        "bidsCount": 7
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 3,
      "totalCount": 25
    }
  }
}
```

---

#### 4.1.3 Get My Requirement
**GET** `/:id`  
**Auth Required:** Yes (Customer)

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 123,
    "categoryName": "Solar Rooftop",
    "status": "bidding_open",
    "systemCapacity": 5,
    "roofType": "flat",
    "address": {
      "city": "Mumbai",
      "state": "Maharashtra"
    },
    "photos": ["url1", "url2"],
    "electricityBills": ["url1", "url2"],
    "estimatedCapacity": 5.5,
    "bidsCount": 7,
    "timeline": {
      "submittedAt": "2026-12-01T10:00:00Z",
      "approvedAt": "2026-12-02T14:00:00Z",
      "biddingDeadline": "2026-12-12T23:59:59Z"
    }
  }
}
```

---

#### 4.1.4 Update My Requirement
**PUT** `/:id`  
**Auth Required:** Yes (Customer)  
**Content-Type:** `multipart/form-data`

Can only update requirements in `draft` or `changes_requested` status.

---

#### 4.1.5 Delete Requirement File
**DELETE** `/:id/files/:fileId`  
**Auth Required:** Yes (Customer)

---

#### 4.1.6 Add Customer Note
**POST** `/:id/notes`  
**Auth Required:** Yes (Customer)

**Request Body:**
```json
{
  "note": "Please review the updated electricity bills"
}
```

---

#### 4.1.7 Cancel My Requirement
**POST** `/:id/cancel`  
**Auth Required:** Yes (Customer)

**Request Body:**
```json
{
  "reason": "Project postponed to next year"
}
```

---

#### 4.1.8 Duplicate My Requirement
**POST** `/:id/duplicate`  
**Auth Required:** Yes (Customer)

Creates a new draft requirement with same details.

---

### 4.2 Admin Requirements Management

**Auth Required:** Yes (Admin with `requirements.review` permission)

#### 4.2.1 Admin Requirements Summary
**GET** `/admin/summary`

**Response:**
```json
{
  "success": true,
  "data": {
    "pendingReview": 15,
    "underReview": 8,
    "biddingOpen": 42,
    "totalThisMonth": 125
  }
}
```

---

#### 4.2.2 Admin List Requirements
**GET** `/admin`

**Query Parameters:**
- `status`: Filter by status
- `category`: Filter by category ID
- `state`: Filter by state
- `city`: Filter by city
- `fromDate`, `toDate`: Date range filter
- `search`: Search by customer name, phone, requirement ID
- `page`, `limit`: Pagination

---

#### 4.2.3 Admin Get Requirement
**GET** `/admin/:id`

---

#### 4.2.4 Admin Modify Requirement
**PATCH** `/admin/:id`

**Request Body:**
```json
{
  "systemCapacity": 6,
  "roofType": "sloped",
  "notes": "Updated capacity based on site assessment"
}
```

---

#### 4.2.5 Admin Add Note
**POST** `/admin/:id/notes`

**Request Body:**
```json
{
  "note": "Called customer for clarification on roof access"
}
```

---

#### 4.2.6 Admin Request Changes
**POST** `/admin/:id/request-changes`

**Request Body:**
```json
{
  "reason": "Need clearer photos of the roof area",
  "specificChanges": [
    "Upload better quality roof photos",
    "Provide last 6 months electricity bills"
  ]
}
```

---

#### 4.2.7 Admin Estimate Capacity
**POST** `/admin/:id/estimate`

**Request Body:**
```json
{
  "estimatedCapacity": 5.5,
  "estimatedBudget": 300000,
  "remarks": "Based on average consumption and roof area"
}
```

---

#### 4.2.8 Admin Approve Requirement
**POST** `/admin/:id/approve`

**Request Body:**
```json
{
  "biddingDuration": 10,  // days
  "remarks": "All documents verified, ready for bidding"
}
```

---

#### 4.2.9 Admin Reject Requirement
**POST** `/admin/:id/reject`

**Request Body:**
```json
{
  "reason": "Insufficient roof space for solar installation"
}
```

---

#### 4.2.10 Admin Update Deadline
**PATCH** `/admin/:id/deadline`

**Request Body:**
```json
{
  "newDeadline": "2026-12-20T23:59:59Z",
  "reason": "Extended due to customer request"
}
```

---

#### 4.2.11 Admin Cancel Requirement
**POST** `/admin/:id/cancel`

**Request Body:**
```json
{
  "reason": "Customer withdrew the requirement",
  "refundAmount": 5000
}
```

---

## 5. Bidding APIs

**Base Path:** `/api/v1/bids`

### 5.1 Vendor Opportunities

#### 5.1.1 List Opportunities
**GET** `/opportunities`  
**Auth Required:** Yes (Approved Vendor)

**Query Parameters:**
- `category`: Filter by category ID
- `state`: Filter by state
- `city`: Filter by city
- `capacityMin`, `capacityMax`: Capacity range
- `status`: active, closing_soon
- `saved`: true (show only saved opportunities)
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "opportunities": [
      {
        "id": 123,
        "categoryName": "Solar Rooftop",
        "systemCapacity": 5,
        "city": "Mumbai",
        "state": "Maharashtra",
        "biddingDeadline": "2026-12-12T23:59:59Z",
        "estimatedBudget": 300000,
        "bidsCount": 7,
        "isSaved": false,
        "daysLeft": 5
      }
    ],
    "pagination": { ... }
  }
}
```

---

#### 5.1.2 Get Opportunity Detail
**GET** `/opportunities/:id`  
**Auth Required:** Yes (Approved Vendor)

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 123,
    "categoryName": "Solar Rooftop",
    "systemCapacity": 5,
    "roofType": "flat",
    "projectType": "residential",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001",
    "estimatedCapacity": 5.5,
    "estimatedBudget": 300000,
    "description": "Need solar installation...",
    "photos": ["url1", "url2"],
    "biddingDeadline": "2026-12-12T23:59:59Z",
    "bidsCount": 7,
    "myBidStatus": null,  // or "submitted", "approved", "rejected"
    "isSaved": false
  }
}
```

---

#### 5.1.3 Save Opportunity
**POST** `/opportunities/:id/save`  
**Auth Required:** Yes (Approved Vendor)

---

#### 5.1.4 Unsave Opportunity
**DELETE** `/opportunities/:id/save`  
**Auth Required:** Yes (Approved Vendor)

---

#### 5.1.5 Report Opportunity
**POST** `/opportunities/:id/report`  
**Auth Required:** Yes (Approved Vendor)

**Request Body:**
```json
{
  "reason": "spam",  // spam, inappropriate, duplicate, fraud
  "details": "This requirement seems fake..."
}
```

---

### 5.2 Vendor Bids Management

#### 5.2.1 Create Bid
**POST** `/`  
**Auth Required:** Yes (Approved Vendor)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
requirementId: 123
quotedAmount: 285000
proposedCapacity: 5.2
installationTimeline: 30
warrantyYears: 10
description: "We propose Tata Solar panels..."
technicalSpec: "Panel: Tata 440W x 12..."
documents[]: file1
documents[]: file2
```

**Response:**
```json
{
  "success": true,
  "message": "Bid submitted successfully",
  "data": {
    "id": 456,
    "status": "submitted"
  }
}
```

---

#### 5.2.2 List My Bids
**GET** `/mine`  
**Auth Required:** Yes (Approved Vendor)

**Query Parameters:**
- `status`: submitted, approved, rejected, shortlisted, finalized
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "bids": [
      {
        "id": 456,
        "requirementId": 123,
        "categoryName": "Solar Rooftop",
        "systemCapacity": 5,
        "quotedAmount": 285000,
        "status": "approved",
        "submittedAt": "2026-12-05T10:00:00Z",
        "customerName": "John Doe (Hidden)",
        "city": "Mumbai"
      }
    ],
    "pagination": { ... }
  }
}
```

---

#### 5.2.3 Update Bid
**PUT** `/:id`  
**Auth Required:** Yes (Approved Vendor)  
**Content-Type:** `multipart/form-data`

Can only update bids in `submitted` or `changes_requested` status before bidding deadline.

---

#### 5.2.4 Withdraw Bid
**DELETE** `/:id`  
**Auth Required:** Yes (Approved Vendor)

Withdraws the bid (can only withdraw if status is `submitted` or `approved`).

---

#### 5.2.5 Reply to Info Request
**POST** `/info-requests/:id/reply`  
**Auth Required:** Yes (Approved Vendor)

**Request Body:**
```json
{
  "reply": "Yes, we can install 5.5kW capacity with Tata 440W panels..."
}
```

---

### 5.3 Customer Bids Management

#### 5.3.1 List Bids for Requirement
**GET** `/requirement/:requirementId`  
**Auth Required:** Yes (Customer)

**Query Parameters:**
- `status`: approved, shortlisted, rejected
- `sortBy`: price_low, price_high, rating_high, rating_low

**Response:**
```json
{
  "success": true,
  "data": {
    "bidsCount": 7,
    "approvedCount": 7,
    "shortlistedCount": 2,
    "unlockedCount": 0,
    "bids": [
      {
        "id": 456,
        "vendorId": 789,
        "vendorName": "****** (Hidden)",
        "vendorRating": 4.5,
        "quotedAmount": 285000,
        "proposedCapacity": 5.2,
        "installationTimeline": 30,
        "warrantyYears": 10,
        "status": "approved",
        "isShortlisted": false,
        "isUnlocked": false,
        "submittedAt": "2026-12-05T10:00:00Z"
      }
    ]
  }
}
```

---

#### 5.3.2 Unlock Bids
**POST** `/requirement/:requirementId/unlock`  
**Auth Required:** Yes (Customer)

Unlocks all approved bids for the requirement (payment required).

**Request Body:**
```json
{
  "paymentMethod": "razorpay",
  "couponCode": "FIRST10"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Payment successful, bids unlocked",
  "data": {
    "paymentId": 123,
    "amount": 500,
    "unlockedBidsCount": 7
  }
}
```

---

#### 5.3.3 Get Vendor Profile
**GET** `/vendor/:vendorId/profile`  
**Auth Required:** Yes (Customer)

Get vendor profile details (only for unlocked bids).

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 789,
    "companyName": "Solar Solutions Pvt Ltd",
    "contactPerson": "Rajesh Kumar",
    "phone": "+919876543210",
    "email": "contact@solarsolutions.com",
    "rating": 4.5,
    "totalReviews": 42,
    "completedProjects": 125,
    "yearEstablished": 2010,
    "about": "Leading solar installation...",
    "serviceAreas": ["Mumbai", "Pune"],
    "certifications": ["ISO 9001", "MNRE Approved"]
  }
}
```

---

#### 5.3.4 Shortlist Bid
**POST** `/:id/shortlist`  
**Auth Required:** Yes (Customer)

---

#### 5.3.5 Unshortlist Bid
**DELETE** `/:id/shortlist`  
**Auth Required:** Yes (Customer)

---

#### 5.3.6 Reject Bid
**POST** `/:id/reject`  
**Auth Required:** Yes (Customer)

**Request Body:**
```json
{
  "reason": "Price too high"
}
```

---

#### 5.3.7 Request Bid Info
**POST** `/:id/request-info`  
**Auth Required:** Yes (Customer)

**Request Body:**
```json
{
  "question": "Can you install 5.5kW capacity instead of 5kW?"
}
```

---

#### 5.3.8 Finalize Bid
**POST** `/:id/finalize`  
**Auth Required:** Yes (Customer)

Finalizes the bid and creates a project.

**Request Body:**
```json
{
  "installationAddress": {
    "addressLine1": "123 Main St",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001"
  },
  "preferredStartDate": "2026-12-20"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Bid finalized successfully",
  "data": {
    "projectCode": "PRJ-2026-001234",
    "projectId": 999
  }
}
```

---

### 5.4 Admin Bids Management

**Auth Required:** Yes (Admin with `bids.verify` permission)

#### 5.4.1 Admin Bids Summary
**GET** `/admin/summary`

#### 5.4.2 Admin List Pending Bids
**GET** `/admin/pending`

#### 5.4.3 Admin List All Bids
**GET** `/admin`

#### 5.4.4 Admin Get Bid
**GET** `/admin/:id`

#### 5.4.5 Admin Approve Bid
**POST** `/admin/:id/approve`

#### 5.4.6 Admin Reject Bid
**POST** `/admin/:id/reject`

**Request Body:**
```json
{
  "reason": "Unrealistic pricing or specification issues"
}
```

#### 5.4.7 Admin Extend Bidding
**PATCH** `/admin/requirements/:id/extend-bidding`

**Request Body:**
```json
{
  "extensionDays": 5,
  "reason": "Customer requested more time"
}
```

---

## 6. Projects APIs

**Base Path:** `/api/v1/projects`

### 6.1 List My Projects
**GET** `/`  
**Auth Required:** Yes

Lists projects based on user role (customer or vendor).

**Query Parameters:**
- `status`: signed, in_progress, on_hold, completed, cancelled
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "projects": [
      {
        "projectCode": "PRJ-2026-001234",
        "categoryName": "Solar Rooftop",
        "systemCapacity": 5.2,
        "status": "in_progress",
        "customerName": "John Doe",
        "vendorName": "Solar Solutions Pvt Ltd",
        "quotedAmount": 285000,
        "city": "Mumbai",
        "createdAt": "2026-12-10T10:00:00Z",
        "progress": 45
      }
    ],
    "pagination": { ... }
  }
}
```

---

### 6.2 Get Project by Code
**GET** `/:code`  
**Auth Required:** Yes

**Response:**
```json
{
  "success": true,
  "data": {
    "projectCode": "PRJ-2026-001234",
    "status": "in_progress",
    "categoryName": "Solar Rooftop",
    "systemCapacity": 5.2,
    "quotedAmount": 285000,
    "installationTimeline": 30,
    "warrantyYears": 10,
    "customer": {
      "name": "John Doe",
      "phone": "+919876543210",
      "email": "john@example.com"
    },
    "vendor": {
      "companyName": "Solar Solutions Pvt Ltd",
      "contactPerson": "Rajesh Kumar",
      "phone": "+919999999999"
    },
    "installationAddress": {
      "addressLine1": "123 Main St",
      "city": "Mumbai",
      "state": "Maharashtra",
      "pincode": "400001"
    },
    "timeline": {
      "signedAt": "2026-12-10T10:00:00Z",
      "scheduledStartDate": "2026-12-20",
      "expectedCompletionDate": "2027-01-19",
      "actualCompletionDate": null
    },
    "milestones": [
      {
        "id": 1,
        "title": "Site Survey",
        "percentage": 10,
        "amount": 28500,
        "status": "completed",
        "completedAt": "2026-12-21T15:00:00Z"
      },
      {
        "id": 2,
        "title": "Material Procurement",
        "percentage": 30,
        "amount": 85500,
        "status": "in_progress",
        "completedAt": null
      }
    ],
    "documents": [
      {
        "id": 1,
        "documentType": "agreement",
        "fileName": "agreement.pdf",
        "uploadedAt": "2026-12-10T10:00:00Z"
      }
    ],
    "paymentSummary": {
      "totalAmount": 285000,
      "paidAmount": 28500,
      "pendingAmount": 256500
    }
  }
}
```

---

### 6.3 Download Agreement
**GET** `/:code/agreement`  
**Auth Required:** Yes

Downloads the project agreement PDF.

---

### 6.4 Vendor Project Management

#### 6.4.1 List Vendor Projects
**GET** `/vendor/mine`  
**Auth Required:** Yes (Vendor)

#### 6.4.2 Get Vendor Project
**GET** `/vendor/:code`  
**Auth Required:** Yes (Vendor)

#### 6.4.3 Post Project Update
**POST** `/:code/updates`  
**Auth Required:** Yes (Vendor)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
title: "Material Delivery Complete"
description: "All solar panels and inverters delivered to site"
photos[]: photo1
photos[]: photo2
files[]: file1
```

#### 6.4.4 Update Milestone
**PATCH** `/:code/milestones/:id`  
**Auth Required:** Yes (Vendor)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
status: completed
remarks: "Site survey completed successfully"
photos[]: photo1
files[]: file1
```

#### 6.4.5 Schedule Project Dates
**PATCH** `/:code/schedule`  
**Auth Required:** Yes (Vendor)

**Request Body:**
```json
{
  "scheduledStartDate": "2026-12-20",
  "expectedCompletionDate": "2027-01-19"
}
```

---

### 6.5 Upload Project Documents
**POST** `/:code/documents`  
**Auth Required:** Yes  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
documentType: "site_plan"
files[]: file1
files[]: file2
```

---

### 6.6 Cancel Project
**POST** `/:code/cancel`  
**Auth Required:** Yes (Customer)

**Request Body:**
```json
{
  "reason": "Financial constraints",
  "refundExpected": true
}
```

---

### 6.7 Admin Project Management

**Auth Required:** Yes (Admin with `projects.manage` permission)

#### 6.7.1 Admin Projects Summary
**GET** `/admin/summary`

#### 6.7.2 Admin List Projects
**GET** `/admin`

#### 6.7.3 Admin Get Project
**GET** `/admin/:code`

#### 6.7.4 Admin Download Agreement
**GET** `/admin/:code/agreement`

#### 6.7.5 Admin Reassign Vendor
**POST** `/admin/:code/reassign-vendor`

**Request Body:**
```json
{
  "newVendorId": 999,
  "reason": "Original vendor unavailable"
}
```

---

## 7. Chat APIs

**Base Path:** `/api/v1/chat`

### 7.1 List Threads
**GET** `/threads`  
**Auth Required:** Yes

**Query Parameters:**
- `projectCode`: Filter by project
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "threads": [
      {
        "id": 1,
        "projectCode": "PRJ-2026-001234",
        "customerName": "John Doe",
        "vendorName": "Solar Solutions Pvt Ltd",
        "lastMessage": "When will materials arrive?",
        "lastMessageAt": "2026-12-15T14:30:00Z",
        "unreadCount": 2
      }
    ],
    "pagination": { ... }
  }
}
```

---

### 7.2 Get Messages
**GET** `/threads/:id/messages`  
**Auth Required:** Yes

**Query Parameters:**
- `before`: Get messages before this message ID (pagination)
- `limit`: Messages per page (default: 50)

**Response:**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": 123,
        "senderId": 1,
        "senderName": "John Doe",
        "senderRole": "customer",
        "content": "When will materials arrive?",
        "attachments": [
          {
            "id": 1,
            "fileName": "site_photo.jpg",
            "fileUrl": "https://..."
          }
        ],
        "sentAt": "2026-12-15T14:30:00Z",
        "isRead": false
      }
    ],
    "hasMore": false
  }
}
```

---

### 7.3 Send Message
**POST** `/threads/:id/messages`  
**Auth Required:** Yes  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
content: "Materials will arrive tomorrow morning"
attachments[]: file1
attachments[]: file2
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 124,
    "content": "Materials will arrive tomorrow morning",
    "sentAt": "2026-12-15T15:00:00Z"
  }
}
```

---

### 7.4 Mark Thread as Read
**POST** `/threads/:id/read`  
**Auth Required:** Yes

Marks all messages in thread as read.

---

### 7.5 Admin Get Project Chat
**GET** `/admin/project/:code`  
**Auth Required:** Yes (Admin with `projects.manage` permission)

---

## 8. Payments APIs

**Base Path:** `/api/v1/payments`

### 8.1 Customer & Vendor Payments

#### 8.1.1 List My Payments
**GET** `/mine`  
**Auth Required:** Yes

**Query Parameters:**
- `projectCode`: Filter by project
- `status`: pending, paid, verified, failed
- `type`: fee, milestone, amc, b2b_order
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "payments": [
      {
        "id": 123,
        "projectCode": "PRJ-2026-001234",
        "type": "milestone",
        "amount": 85500,
        "status": "verified",
        "dueDate": "2026-12-25",
        "paidAt": "2026-12-24T10:00:00Z",
        "paymentMethod": "razorpay"
      }
    ],
    "pagination": { ... }
  }
}
```

---

#### 8.1.2 Get Project Payments
**GET** `/project/:code`  
**Auth Required:** Yes

**Response:**
```json
{
  "success": true,
  "data": {
    "projectCode": "PRJ-2026-001234",
    "totalAmount": 285000,
    "paidAmount": 114000,
    "pendingAmount": 171000,
    "payments": [
      {
        "id": 123,
        "type": "milestone",
        "milestoneTitle": "Site Survey",
        "amount": 28500,
        "status": "verified",
        "paidAt": "2026-12-21T10:00:00Z"
      }
    ]
  }
}
```

---

#### 8.1.3 Pay Fee
**POST** `/fee`  
**Auth Required:** Yes

Pay platform fee (e.g., bid unlock fee, requirement fee).

**Request Body:**
```json
{
  "feeType": "bid_unlock",
  "referenceId": 123,
  "paymentMethod": "razorpay",
  "couponCode": "FIRST10"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "paymentId": 456,
    "razorpayOrderId": "order_xxx",
    "amount": 450,  // After discount
    "currency": "INR"
  }
}
```

---

#### 8.1.4 Pay Milestone
**POST** `/milestone/:id/pay`  
**Auth Required:** Yes (Customer)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
paymentMethod: "razorpay" or "bank_transfer"
transactionId: "txn_xxx" (for bank_transfer)
file: proof.pdf (for bank_transfer)
```

**Response:**
```json
{
  "success": true,
  "message": "Payment initiated",
  "data": {
    "paymentId": 789,
    "razorpayOrderId": "order_xxx",  // Only for razorpay
    "amount": 85500
  }
}
```

---

#### 8.1.5 Submit Milestone Proof
**POST** `/milestone/:id/proof`  
**Auth Required:** Yes (Customer)  
**Content-Type:** `multipart/form-data`

Upload payment proof for bank transfer payments.

**Form Data:**
```
file: proof.pdf
transactionId: "REF123456789"
remarks: "NEFT transfer completed"
```

---

#### 8.1.6 Pay Milestone Schedule (Legacy)
**POST** `/schedules/:scheduleId/pay`  
**Auth Required:** Yes (Customer)

Backward-compatible endpoint from Phase 9.

---

### 8.2 Invoices

#### 8.2.1 List My Invoices
**GET** `/invoices`  
**Auth Required:** Yes

**Query Parameters:**
- `projectCode`: Filter by project
- `fromDate`, `toDate`: Date range
- `page`, `limit`: Pagination

#### 8.2.2 Download Invoice PDF
**GET** `/invoices/:id/pdf`  
**Auth Required:** Yes

---

### 8.3 Vendor Settlements

#### 8.3.1 Get Vendor Summary
**GET** `/vendor/summary`  
**Auth Required:** Yes (Vendor)

**Response:**
```json
{
  "success": true,
  "data": {
    "availableBalance": 150000,
    "pendingSettlements": 200000,
    "totalEarnings": 2500000,
    "pendingWithdrawals": 50000
  }
}
```

#### 8.3.2 Confirm Vendor Settlement
**POST** `/vendor/settlements/:id/confirm`  
**Auth Required:** Yes (Vendor)

Confirms receipt of settlement amount in bank account.

---

### 8.4 Admin Payment Management

**Auth Required:** Yes (Admin with appropriate permissions)

#### 8.4.1 Admin Payment Summary
**GET** `/admin/summary`

#### 8.4.2 Admin List Pending Payments
**GET** `/admin/pending`

#### 8.4.3 Admin List All Payments
**GET** `/admin`

#### 8.4.4 Admin Verify Payment
**POST** `/admin/:id/verify`

Verifies a bank transfer payment.

#### 8.4.5 Admin Reject Payment
**POST** `/admin/:id/reject`

**Request Body:**
```json
{
  "reason": "Invalid transaction reference"
}
```

#### 8.4.6 Admin List Settlements
**GET** `/admin/settlements`

#### 8.4.7 Admin Release Settlement
**POST** `/admin/settlements/release`

**Request Body:**
```json
{
  "vendorId": 789,
  "amount": 150000,
  "remarks": "Settlement for 3 completed projects"
}
```

#### 8.4.8 Admin List Wallets
**GET** `/admin/wallets`

#### 8.4.9 Admin Get Wallet Detail
**GET** `/admin/wallets/:vendorId`

#### 8.4.10 Admin Get Ledger
**GET** `/admin/ledger`

#### 8.4.11 Admin List Invoices
**GET** `/admin/invoices`

#### 8.4.12 Admin List Refunds
**GET** `/admin/refunds`

#### 8.4.13 Admin Create Refund
**POST** `/admin/refund`

**Request Body:**
```json
{
  "paymentId": 123,
  "amount": 5000,
  "reason": "Project cancelled"
}
```

---

### 8.5 Payment Webhook
**POST** `/webhook`

Webhook endpoint for payment gateway callbacks (e.g., Razorpay).

---

## 9. Completion APIs

**Base Path:** `/api/v1/completion`

### 9.1 Request Completion
**POST** `/:code/request`  
**Auth Required:** Yes (Vendor)  
**Content-Type:** `multipart/form-data`

Vendor marks installation complete and uploads completion photos/documents. Generates OTP for customer.

**Form Data:**
```
remarks: "Installation completed as per specifications"
photos[]: photo1
photos[]: photo2
documents[]: doc1
```

**Response:**
```json
{
  "success": true,
  "message": "Completion requested, OTP sent to customer",
  "data": {
    "otpSentAt": "2026-12-30T10:00:00Z"
  }
}
```

---

### 9.2 Resend OTP
**POST** `/:code/resend`  
**Auth Required:** Yes (Vendor)

Resend completion OTP to customer (with cooldown period).

---

### 9.3 Verify OTP
**POST** `/:code/verify`  
**Auth Required:** Yes (Vendor)

Vendor enters customer's OTP to complete the project.

**Request Body:**
```json
{
  "otp": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Project completed successfully",
  "data": {
    "projectCode": "PRJ-2026-001234",
    "completedAt": "2026-12-30T11:00:00Z",
    "dlpExpiresAt": "2027-12-30T23:59:59Z"
  }
}
```

---

### 9.4 Get Customer OTP
**GET** `/:code/otp`  
**Auth Required:** Yes (Customer)

Customer retrieves their OTP to share with vendor after inspection.

**Response:**
```json
{
  "success": true,
  "data": {
    "otp": "123456",
    "expiresAt": "2026-12-30T12:00:00Z"
  }
}
```

---

### 9.5 Withhold OTP
**POST** `/:code/withhold`  
**Auth Required:** Yes (Customer)

Customer withholds OTP if installation is not satisfactory.

**Request Body:**
```json
{
  "reason": "Panel alignment not correct, needs adjustment"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP withheld, vendor notified"
}
```

---

### 9.6 Get Completion Detail
**GET** `/:code`  
**Auth Required:** Yes

View completion photos, documents, and OTP status (OTP value not exposed).

**Response:**
```json
{
  "success": true,
  "data": {
    "projectCode": "PRJ-2026-001234",
    "completionStatus": "otp_sent",  // otp_sent, withheld, verified
    "requestedAt": "2026-12-30T10:00:00Z",
    "photos": ["url1", "url2"],
    "documents": ["url1"],
    "vendorRemarks": "Installation completed as per specifications",
    "customerWithholdReason": null
  }
}
```

---

## 10. Reviews APIs

**Base Path:** `/api/v1/reviews`

### 10.1 Get Vendor Reviews
**GET** `/vendor/:vendorId`  
**Auth Optional**

**Query Parameters:**
- `rating`: Filter by rating (1-5)
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "vendorId": 789,
    "averageRating": 4.5,
    "totalReviews": 42,
    "ratingDistribution": {
      "5": 25,
      "4": 12,
      "3": 3,
      "2": 1,
      "1": 1
    },
    "reviews": [
      {
        "id": 123,
        "customerName": "John D.",
        "rating": 5,
        "comment": "Excellent service, very professional team",
        "photos": ["url1", "url2"],
        "projectCode": "PRJ-2026-001234",
        "createdAt": "2027-01-05T10:00:00Z",
        "vendorReply": {
          "reply": "Thank you for your feedback!",
          "repliedAt": "2027-01-06T14:00:00Z"
        }
      }
    ],
    "pagination": { ... }
  }
}
```

---

### 10.2 List My Reviews
**GET** `/mine`  
**Auth Required:** Yes (Customer)

List all reviews written by the customer.

---

### 10.3 Get Project Review
**GET** `/project/:code`  
**Auth Required:** Yes

Get review for a specific project.

---

### 10.4 Create Review
**POST** `/`  
**Auth Required:** Yes (Customer)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
projectCode: "PRJ-2026-001234"
rating: 5
comment: "Excellent service"
photos[]: photo1
photos[]: photo2
```

**Response:**
```json
{
  "success": true,
  "message": "Review submitted successfully",
  "data": {
    "id": 123,
    "rating": 5
  }
}
```

---

### 10.5 Update Review
**PUT** `/:id`  
**Auth Required:** Yes (Customer)  
**Content-Type:** `multipart/form-data`

Can only update within review_edit_window_days (from config).

**Form Data:**
```
rating: 4
comment: "Updated review text"
photos[]: new_photo1
```

---

### 10.6 Reply to Review
**POST** `/:id/reply`  
**Auth Required:** Yes (Vendor)

Vendor can reply once to each review.

**Request Body:**
```json
{
  "reply": "Thank you for your valuable feedback!"
}
```

---

## 11. Issues & Support APIs

**Base Path:** `/api/v1/issues` and `/api/v1/support`

### 11.1 Issues Management

#### 11.1.1 Create Issue
**POST** `/issues`  
**Auth Required:** Yes (Customer)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
projectCode: "PRJ-2026-001234"
issueType: "quality"  // quality, service, payment, other
priority: "high"  // low, medium, high, critical
title: "Panel not generating expected output"
description: "Installed panel showing 20% less output"
attachments[]: file1
attachments[]: file2
```

**Response:**
```json
{
  "success": true,
  "message": "Issue created successfully",
  "data": {
    "id": 456,
    "ticketNumber": "ISS-2027-00456",
    "status": "open"
  }
}
```

---

#### 11.1.2 List My Issues
**GET** `/issues`  
**Auth Required:** Yes

**Query Parameters:**
- `status`: open, assigned, in_progress, resolved, closed
- `priority`: low, medium, high, critical
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "issues": [
      {
        "id": 456,
        "ticketNumber": "ISS-2027-00456",
        "projectCode": "PRJ-2026-001234",
        "issueType": "quality",
        "priority": "high",
        "title": "Panel not generating expected output",
        "status": "in_progress",
        "createdAt": "2027-01-10T10:00:00Z",
        "assignedTo": "Support Team A"
      }
    ],
    "pagination": { ... }
  }
}
```

---

#### 11.1.3 Get Issue Detail
**GET** `/issues/:id`  
**Auth Required:** Yes

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 456,
    "ticketNumber": "ISS-2027-00456",
    "projectCode": "PRJ-2026-001234",
    "issueType": "quality",
    "priority": "high",
    "title": "Panel not generating expected output",
    "description": "Installed panel showing 20% less output",
    "status": "in_progress",
    "attachments": ["url1", "url2"],
    "createdAt": "2027-01-10T10:00:00Z",
    "assignedTo": {
      "name": "Support Team A",
      "assignedAt": "2027-01-10T11:00:00Z"
    },
    "comments": [
      {
        "id": 1,
        "author": "John Doe",
        "role": "customer",
        "comment": "Still facing the issue",
        "createdAt": "2027-01-11T10:00:00Z"
      }
    ],
    "resolution": null
  }
}
```

---

#### 11.1.4 Add Comment
**POST** `/issues/:id/comments`  
**Auth Required:** Yes

**Request Body:**
```json
{
  "comment": "Vendor visited site today for inspection"
}
```

---

#### 11.1.5 Reopen Issue
**POST** `/issues/:id/reopen`  
**Auth Required:** Yes

**Request Body:**
```json
{
  "reason": "Issue still persists after resolution"
}
```

---

#### 11.1.6 Resolve Issue
**POST** `/issues/:id/resolve`  
**Auth Required:** Yes

**Request Body:**
```json
{
  "resolution": "Replaced faulty panel, now generating expected output"
}
```

---

### 11.2 Admin Issues Management

**Auth Required:** Yes (Admin with `issues.manage` permission)

#### 11.2.1 Admin Issues Summary
**GET** `/issues/admin/summary`

#### 11.2.2 Admin List Assignees
**GET** `/issues/admin/assignees`

#### 11.2.3 Admin List Issues
**GET** `/issues/admin`

#### 11.2.4 Admin Get Issue
**GET** `/issues/admin/:id`

#### 11.2.5 Admin Assign Issue
**POST** `/issues/admin/:id/assign`

**Request Body:**
```json
{
  "assigneeId": 5
}
```

#### 11.2.6 Admin Update Status
**POST** `/issues/admin/:id/status`

**Request Body:**
```json
{
  "status": "in_progress"
}
```

#### 11.2.7 Admin Resolve Issue
**POST** `/issues/admin/:id/resolve`

#### 11.2.8 Admin Mediate Issue
**POST** `/issues/admin/:id/mediate`

**Request Body:**
```json
{
  "mediationNotes": "Both parties agreed to panel replacement",
  "actionTaken": "Instructed vendor to replace panel within 3 days"
}
```

---

### 11.3 Support Tickets

**Base Path:** `/api/v1/support`

#### 11.3.1 Create Support Ticket
**POST** `/tickets`  
**Auth Required:** Yes  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
category: "technical"  // technical, billing, account, general
subject: "Unable to upload documents"
message: "Getting error when trying to upload KYC documents"
file: screenshot.png
```

**Response:**
```json
{
  "success": true,
  "message": "Support ticket created",
  "data": {
    "id": 789,
    "ticketNumber": "SUP-2026-00789"
  }
}
```

---

#### 11.3.2 List My Support Tickets
**GET** `/tickets`  
**Auth Required:** Yes

---

#### 11.3.3 Admin List Support Tickets
**GET** `/admin/tickets`  
**Auth Required:** Yes (Admin with `issues.manage` permission)

---

#### 11.3.4 Admin Update Support Ticket
**PATCH** `/admin/tickets/:id`  
**Auth Required:** Yes (Admin with `issues.manage` permission)

**Request Body:**
```json
{
  "status": "resolved",
  "adminResponse": "Issue has been fixed, please try again"
}
```

---

## 12. DLP (Defect Liability Period) APIs

**Base Path:** `/api/v1/dlp`

### 12.1 Customer DLP

#### 12.1.1 List Customer DLP Records
**GET** `/records`  
**Auth Required:** Yes (Customer)

**Alias:** `/projects` (same endpoint)

Lists all DLP records (active and expired) for customer's completed projects.

**Response:**
```json
{
  "success": true,
  "data": {
    "records": [
      {
        "id": 1,
        "projectCode": "PRJ-2026-001234",
        "categoryName": "Solar Rooftop",
        "vendorName": "Solar Solutions Pvt Ltd",
        "completedAt": "2026-12-30T11:00:00Z",
        "dlpExpiresAt": "2027-12-30T23:59:59Z",
        "status": "active",
        "openRequests": 1
      }
    ]
  }
}
```

---

#### 12.1.2 List DLP Requests
**GET** `/requests`  
**Auth Required:** Yes

Lists all DLP service requests.

**Query Parameters:**
- `status`: open, vendor_assigned, in_review, resolved, closed
- `page`, `limit`: Pagination

---

#### 12.1.3 Create DLP Request
**POST** `/requests`  
**Auth Required:** Yes (Customer)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
projectCode: "PRJ-2026-001234"
issueType: "defect"  // defect, maintenance, performance
priority: "medium"
description: "Inverter showing error code"
photos[]: photo1
photos[]: photo2
files[]: file1
```

**Response:**
```json
{
  "success": true,
  "message": "DLP request created",
  "data": {
    "id": 123,
    "requestNumber": "DLP-2027-00123"
  }
}
```

---

#### 12.1.4 Get DLP Request Detail
**GET** `/requests/:id`  
**Auth Required:** Yes

---

#### 12.1.5 Customer Confirm Request
**POST** `/requests/:id/confirm`  
**Auth Required:** Yes (Customer)

Confirms DLP issue resolution.

**Request Body:**
```json
{
  "satisfied": true,
  "feedback": "Issue fixed properly, working fine now"
}
```

---

#### 12.1.6 Customer Reject Resolution
**POST** `/requests/:id/reject-resolution`  
**Auth Required:** Yes (Customer)

Rejects vendor's resolution and escalates to admin.

**Request Body:**
```json
{
  "reason": "Issue still persists, not properly fixed"
}
```

---

### 12.2 Vendor DLP

#### 12.2.1 List Assigned DLP Requests
**GET** `/assigned`  
**Auth Required:** Yes (Vendor)

#### 12.2.2 Review DLP Request
**PATCH** `/requests/:id/review`  
**Auth Required:** Yes (Vendor)

Vendor acknowledges the DLP request.

**Request Body:**
```json
{
  "estimatedResolutionDate": "2027-01-15"
}
```

---

#### 12.2.3 Resolve DLP Request
**POST** `/requests/:id/resolve`  
**Auth Required:** Yes (Vendor)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
resolution: "Replaced faulty inverter component"
files[]: file1
photos[]: photo1
```

---

#### 12.2.4 Respond to DLP Request
**POST** `/requests/:id/respond`  
**Auth Required:** Yes (Vendor)  
**Content-Type:** `multipart/form-data`

Vendor provides update/response to customer.

**Form Data:**
```
response: "Will visit site tomorrow for inspection"
attachments[]: file1
```

---

### 12.3 Admin DLP Management

**Auth Required:** Yes (Admin with `dlp.manage` permission)

#### 12.3.1 Admin List DLP Requests
**GET** `/admin`

#### 12.3.2 Admin List Escalated DLP
**GET** `/admin/escalated`

#### 12.3.3 Admin Decide Request
**POST** `/admin/:id/decide`

**Request Body:**
```json
{
  "decision": "valid",  // valid, invalid
  "remarks": "Customer concern is valid, instructed vendor to revisit"
}
```

---

#### 12.3.4 Admin Mark as Genuine
**POST** `/admin/:id/genuine`

**Request Body:**
```json
{
  "remarks": "Verified as genuine defect, vendor responsible"
}
```

---

#### 12.3.5 Admin Mark as Fraud
**POST** `/admin/:id/fraud`

**Request Body:**
```json
{
  "reason": "Customer attempting to misuse DLP for free maintenance",
  "action": "Closed with no action"
}
```

---

## 13. AMC (Annual Maintenance Contract) APIs

**Base Path:** `/api/v1/amc`

### 13.1 Config & Plans

#### 13.1.1 Get AMC Config
**GET** `/config`

Public endpoint to get AMC configuration.

**Response:**
```json
{
  "success": true,
  "data": {
    "enabled": true,
    "minCapacityKw": 3,
    "visitsPerYear": 4,
    "responseTimeHours": 48
  }
}
```

---

#### 13.1.2 List AMC Plans
**GET** `/plans`

Public endpoint to list available fixed AMC plans.

**Response:**
```json
{
  "success": true,
  "data": {
    "plans": [
      {
        "id": 1,
        "name": "Basic AMC",
        "durationMonths": 12,
        "visitsPerYear": 2,
        "pricePerKw": 1500,
        "description": "Annual maintenance with 2 visits",
        "features": [
          "2 preventive maintenance visits",
          "Basic cleaning and inspection",
          "Report generation"
        ]
      },
      {
        "id": 2,
        "name": "Premium AMC",
        "durationMonths": 12,
        "visitsPerYear": 4,
        "pricePerKw": 2500,
        "description": "Quarterly maintenance with priority support",
        "features": [
          "4 preventive maintenance visits",
          "Thorough cleaning and inspection",
          "Priority support",
          "Performance optimization"
        ]
      }
    ]
  }
}
```

---

#### 13.1.3 Subscribe to Plan
**POST** `/subscribe`  
**Auth Required:** Yes (Customer)

**Request Body:**
```json
{
  "planId": 2,
  "projectCode": "PRJ-2026-001234",
  "paymentMethod": "razorpay"
}
```

**Response:**
```json
{
  "success": true,
  "message": "AMC subscription created",
  "data": {
    "subscriptionId": 456,
    "amount": 13000,  // 5.2kW x 2500
    "razorpayOrderId": "order_xxx"
  }
}
```

---

### 13.2 Customer AMC

#### 13.2.1 Create AMC Requirement
**POST** `/requirements`  
**Auth Required:** Yes (Customer)  
**Content-Type:** `multipart/form-data`

Create custom AMC requirement (goes through bidding pipeline).

**Form Data:**
```
projectCode: "PRJ-2026-001234"
systemCapacity: 5.2
serviceType: "om"  // O&M
visitsPerYear: 6
description: "Need quarterly maintenance with cleaning"
photos[]: photo1
```

---

#### 13.2.2 List AMC Requirements
**GET** `/requirements`  
**Auth Required:** Yes (Customer)

---

#### 13.2.3 List Customer Subscriptions
**GET** `/subscriptions`  
**Auth Required:** Yes (Customer)

**Query Parameters:**
- `status`: active, expired, cancelled
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "subscriptions": [
      {
        "id": 456,
        "planName": "Premium AMC",
        "projectCode": "PRJ-2026-001234",
        "systemCapacity": 5.2,
        "startDate": "2027-01-01",
        "endDate": "2027-12-31",
        "status": "active",
        "visitsCompleted": 2,
        "totalVisits": 4,
        "nextVisitDue": "2027-07-01",
        "vendorName": "Solar Solutions Pvt Ltd"
      }
    ],
    "pagination": { ... }
  }
}
```

---

#### 13.2.4 Get Subscription Detail
**GET** `/subscriptions/:id`  
**Auth Required:** Yes

---

#### 13.2.5 Schedule Visit
**POST** `/subscriptions/:id/schedule-visit`  
**Auth Required:** Yes (Customer)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
preferredDate: "2027-04-15"
preferredTime: "10:00"
remarks: "Please bring cleaning equipment"
```

---

#### 13.2.6 Renew Subscription
**POST** `/subscriptions/:id/renew`  
**Auth Required:** Yes (Customer)

**Request Body:**
```json
{
  "planId": 2,
  "paymentMethod": "razorpay"
}
```

---

### 13.3 Vendor AMC

#### 13.3.1 List Assigned AMC Contracts
**GET** `/assigned`  
**Auth Required:** Yes (Vendor)

**Query Parameters:**
- `status`: active, expired
- `page`, `limit`: Pagination

---

#### 13.3.2 Vendor Schedule Visit
**POST** `/visits/:id/schedule`  
**Auth Required:** Yes (Vendor)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
scheduledDate: "2027-04-15"
scheduledTime: "10:00"
technicianName: "Ramesh Kumar"
remarks: "Will perform complete system check"
```

---

#### 13.3.3 Vendor Complete Visit
**POST** `/visits/:id/complete`  
**Auth Required:** Yes (Vendor)  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
findings: "All panels cleaned, connections checked, performance normal"
recommendations: "No immediate action required"
photos[]: photo1
photos[]: photo2
report: service_report.pdf
```

---

#### 13.3.4 Download Visit Report
**GET** `/visits/:id/report`  
**Auth Required:** Yes

---

### 13.4 Admin AMC Management

**Auth Required:** Yes (Admin with `dlp.manage` permission)

#### 13.4.1 Admin List Plans
**GET** `/admin/plans`

#### 13.4.2 Admin Create Plan
**POST** `/admin/plans`

**Request Body:**
```json
{
  "name": "Elite AMC",
  "durationMonths": 24,
  "visitsPerYear": 6,
  "pricePerKw": 4000,
  "description": "24-month premium maintenance",
  "features": [
    "6 visits per year",
    "24/7 support",
    "Advanced diagnostics"
  ]
}
```

---

#### 13.4.3 Admin Update Plan
**PUT** `/admin/plans/:id`

#### 13.4.4 Admin List Subscriptions
**GET** `/admin/subscriptions`

#### 13.4.5 Admin Assign Vendor
**POST** `/admin/subscriptions/:id/assign-vendor`

**Request Body:**
```json
{
  "vendorId": 789,
  "remarks": "Assigned based on location proximity"
}
```

---

#### 13.4.6 Admin List Reports
**GET** `/admin/reports`

---

## 14. B2B (Business to Business) APIs

**Base Path:** `/api/v1/b2b`  
**Auth Required:** Yes (Approved Vendor)

All B2B APIs are restricted to approved vendors only.

### 14.1 B2B Profile

#### 14.1.1 Get B2B Profile
**GET** `/profile`

**Response:**
```json
{
  "success": true,
  "data": {
    "vendorId": 789,
    "companyName": "Solar Solutions Pvt Ltd",
    "b2bEnabled": true,
    "totalListings": 15,
    "activeRequirements": 5,
    "completedOrders": 23
  }
}
```

---

### 14.2 B2B Listings (Sell Products)

#### 14.2.1 List My Listings
**GET** `/listings`

**Query Parameters:**
- `category`: Filter by category
- `status`: active, sold_out, inactive
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "listings": [
      {
        "id": 123,
        "title": "Tata Solar Panel 440W",
        "category": "solar_panel",
        "brand": "Tata Solar",
        "quantity": 100,
        "pricePerUnit": 12000,
        "minOrderQty": 10,
        "status": "active",
        "createdAt": "2026-12-01T10:00:00Z"
      }
    ],
    "pagination": { ... }
  }
}
```

---

#### 14.2.2 Create Listing
**POST** `/listings`  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
title: "Tata Solar Panel 440W"
category: "solar_panel"
brand: "Tata Solar"
model: "TP440M"
specifications: "Monocrystalline, 440W, 25 years warranty"
quantity: 100
pricePerUnit: 12000
minOrderQty: 10
deliveryTime: 7
image: product.jpg
```

---

#### 14.2.3 Update Listing
**PUT** `/listings/:id`  
**Content-Type:** `multipart/form-data`

---

#### 14.2.4 Delete Listing
**DELETE** `/listings/:id`

---

### 14.3 B2B Requirements (Buy Products)

#### 14.3.1 List B2B Requirements
**GET** `/requirements`

**Query Parameters:**
- `category`: Filter by category
- `status`: open, closed, finalized
- `mine`: true (show only my requirements)
- `saved`: true (show only saved)
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "requirements": [
      {
        "id": 456,
        "title": "Need 50 Luminous Inverters 5kW",
        "category": "inverter",
        "brand": "Luminous",
        "quantity": 50,
        "budgetPerUnit": 25000,
        "deliveryLocation": "Mumbai, Maharashtra",
        "deadline": "2027-01-15T23:59:59Z",
        "bidsCount": 8,
        "status": "open",
        "createdAt": "2026-12-15T10:00:00Z"
      }
    ],
    "pagination": { ... }
  }
}
```

---

#### 14.3.2 Create B2B Requirement
**POST** `/requirements`  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
title: "Need 50 Luminous Inverters 5kW"
category: "inverter"
brand: "Luminous"
model: "NXG1500"
specifications: "5kW, hybrid, with battery charging"
quantity: 50
budgetPerUnit: 25000
deliveryLocation: "Mumbai, Maharashtra"
deadline: "2027-01-15"
files[]: spec.pdf
```

---

#### 14.3.3 Get B2B Requirement Detail
**GET** `/requirements/:id`

---

#### 14.3.4 Save B2B Requirement
**POST** `/requirements/:id/save`

---

#### 14.3.5 Unsave B2B Requirement
**DELETE** `/requirements/:id/save`

---

#### 14.3.6 Submit Bid on B2B Requirement
**POST** `/requirements/:id/bids`  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
pricePerUnit: 24000
quantity: 50
deliveryTime: 10
paymentTerms: "50% advance, 50% on delivery"
remarks: "Genuine Luminous products with warranty"
files[]: catalogue.pdf
```

---

#### 14.3.7 Finalize B2B Requirement
**POST** `/requirements/:id/finalize`

**Request Body:**
```json
{
  "bidId": 789,
  "deliveryAddress": {
    "addressLine1": "Warehouse 5, Industrial Area",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Order created successfully",
  "data": {
    "orderId": 999,
    "orderNumber": "B2B-2027-00999"
  }
}
```

---

### 14.4 B2B Bids Management

#### 14.4.1 Update My Bid
**PUT** `/bids/:id`  
**Content-Type:** `multipart/form-data`

---

#### 14.4.2 Delete My Bid
**DELETE** `/bids/:id`

---

### 14.5 B2B Orders

#### 14.5.1 List My Orders
**GET** `/orders`

**Query Parameters:**
- `role`: buyer, seller
- `status`: pending, paid, dispatched, delivered, completed, disputed
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "orders": [
      {
        "id": 999,
        "orderNumber": "B2B-2027-00999",
        "title": "50 Luminous Inverters 5kW",
        "quantity": 50,
        "pricePerUnit": 24000,
        "totalAmount": 1200000,
        "status": "dispatched",
        "buyerCompany": "ABC Solar Pvt Ltd",
        "sellerCompany": "XYZ Components Ltd",
        "myRole": "buyer",
        "createdAt": "2027-01-10T10:00:00Z"
      }
    ],
    "pagination": { ... }
  }
}
```

---

#### 14.5.2 Pay for Order
**POST** `/orders/:id/pay`

**Request Body:**
```json
{
  "paymentMethod": "bank_transfer",
  "transactionId": "TXN123456789"
}
```

---

#### 14.5.3 Dispute Order
**POST** `/orders/:id/dispute`  
**Content-Type:** `multipart/form-data`

**Form Data:**
```
reason: "Received wrong model"
description: "Ordered NXG1500 but received NXG1000"
files[]: photo1
files[]: photo2
```

---

### 14.6 Report B2B Activity

#### 14.6.1 Report Listing/Requirement
**POST** `/reports`

**Request Body:**
```json
{
  "entityType": "listing",  // listing, requirement, vendor
  "entityId": 123,
  "reason": "fraud",  // fraud, spam, inappropriate, counterfeit
  "details": "Selling counterfeit products"
}
```

---

## 15. Admin APIs

**Base Path:** `/api/v1/admin`

### 15.1 Permissions & Roles

#### 15.1.1 Get All Permissions
**GET** `/permissions`  
**Auth Required:** Yes (Admin with `roles.manage`)

**Response:**
```json
{
  "success": true,
  "data": {
    "permissions": [
      {
        "id": 1,
        "code": "vendors.kyc.review",
        "name": "Review Vendor KYC",
        "module": "vendors"
      },
      {
        "id": 2,
        "code": "requirements.review",
        "name": "Review Requirements",
        "module": "requirements"
      }
    ]
  }
}
```

---

#### 15.1.2 Get All Roles
**GET** `/roles`  
**Auth Required:** Yes (Admin with `roles.manage`)

**Response:**
```json
{
  "success": true,
  "data": {
    "roles": [
      {
        "id": 1,
        "name": "Super Admin",
        "isAdmin": true,
        "permissionsCount": 25
      },
      {
        "id": 2,
        "name": "Marketplace Admin",
        "isAdmin": true,
        "permissionsCount": 15
      }
    ]
  }
}
```

---

#### 15.1.3 Get Role by ID
**GET** `/roles/:id`  
**Auth Required:** Yes (Admin with `roles.manage`)

#### 15.1.4 Create Role
**POST** `/roles`  
**Auth Required:** Yes (Admin with `roles.manage`)

**Request Body:**
```json
{
  "name": "Finance Admin",
  "description": "Manages payments and settlements",
  "isAdmin": true
}
```

---

#### 15.1.5 Update Role
**PUT** `/roles/:id`  
**Auth Required:** Yes (Admin with `roles.manage`)

#### 15.1.6 Assign Permissions to Role
**PUT** `/roles/:id/permissions`  
**Auth Required:** Yes (Admin with `roles.manage`)

**Request Body:**
```json
{
  "permissionIds": [1, 2, 5, 8, 12]
}
```

---

### 15.2 Admin Users

#### 15.2.1 Get All Admin Users
**GET** `/admin-users`  
**Auth Required:** Yes (Admin with `roles.manage`)

**Response:**
```json
{
  "success": true,
  "data": {
    "adminUsers": [
      {
        "id": 1,
        "email": "admin@example.com",
        "name": "Super Admin",
        "roles": ["Super Admin"],
        "status": "active",
        "createdAt": "2026-01-01T00:00:00Z"
      }
    ]
  }
}
```

---

#### 15.2.2 Get Admin User by ID
**GET** `/admin-users/:id`  
**Auth Required:** Yes (Admin with `roles.manage`)

#### 15.2.3 Create Admin User
**POST** `/admin-users`  
**Auth Required:** Yes (Admin with `roles.manage`)

**Request Body:**
```json
{
  "email": "newadmin@example.com",
  "password": "SecurePassword123",
  "name": "John Admin",
  "roleIds": [2, 3]
}
```

---

#### 15.2.4 Update Admin User Status
**PATCH** `/admin-users/:id/status`  
**Auth Required:** Yes (Admin with `roles.manage`)

**Request Body:**
```json
{
  "status": "inactive"  // active, inactive
}
```

---

### 15.3 Audit Logs

#### 15.3.1 Get Audit Logs
**GET** `/audit-logs`  
**Auth Required:** Yes (Admin with `audit.view`)

**Query Parameters:**
- `userId`: Filter by user
- `action`: Filter by action type
- `module`: Filter by module
- `fromDate`, `toDate`: Date range
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "id": 1234,
        "userId": 5,
        "userName": "admin@example.com",
        "action": "vendor_kyc_approved",
        "module": "vendors",
        "details": {
          "vendorId": 789,
          "vendorName": "Solar Solutions Pvt Ltd"
        },
        "ipAddress": "192.168.1.1",
        "timestamp": "2026-12-15T14:30:00Z"
      }
    ],
    "pagination": { ... }
  }
}
```

---

### 15.4 Dashboard

#### 15.4.1 Get Admin Dashboard
**GET** `/dashboard`  
**Auth Required:** Yes (Admin with `dashboard.view`)

**Response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalCustomers": 1250,
      "totalVendors": 320,
      "activeProjects": 85,
      "totalRevenue": 125000000
    },
    "pending": {
      "requirements": 15,
      "bids": 42,
      "payments": 23,
      "kycReviews": 8
    },
    "recent": {
      "newRequirements": 12,
      "newProjects": 8,
      "completedProjects": 5
    },
    "charts": {
      "monthlyRevenue": [ ... ],
      "projectsByStatus": [ ... ]
    }
  }
}
```

---

### 15.5 Vendors Management

#### 15.5.1 List Vendors
**GET** `/vendors`  
**Auth Required:** Yes (Admin with `vendors.kyc.review`)

**Query Parameters:**
- `kycStatus`: pending, submitted, approved, rejected
- `suspensionStatus`: active, suspended
- `state`: Filter by state
- `search`: Search by name, email, phone
- `page`, `limit`: Pagination

---

#### 15.5.2 Get Vendor Detail
**GET** `/vendors/:id`  
**Auth Required:** Yes (Admin with `vendors.kyc.review`)

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 789,
    "userId": 456,
    "businessType": "company",
    "companyName": "Solar Solutions Pvt Ltd",
    "gstin": "27AABCU9603R1ZM",
    "pan": "AABCU9603R",
    "contactPerson": "Rajesh Kumar",
    "phone": "+919876543210",
    "email": "contact@solarsolutions.com",
    "kycStatus": "submitted",
    "kycSubmittedAt": "2026-12-10T10:00:00Z",
    "suspensionStatus": null,
    "documents": [
      {
        "id": 1,
        "documentType": "gstin",
        "fileName": "gstin_certificate.pdf",
        "uploadedAt": "2026-12-10T09:00:00Z"
      }
    ],
    "bankAccounts": [
      {
        "id": 1,
        "accountNumber": "****7890",
        "bankName": "HDFC Bank",
        "isPrimary": true
      }
    ],
    "stats": {
      "totalBids": 45,
      "wonProjects": 23,
      "completedProjects": 18,
      "averageRating": 4.5
    }
  }
}
```

---

#### 15.5.3 Approve Vendor KYC
**POST** `/vendors/:id/kyc/approve`  
**Auth Required:** Yes (Admin with `vendors.kyc.review`)

**Request Body:**
```json
{
  "remarks": "All documents verified successfully"
}
```

---

#### 15.5.4 Reject Vendor KYC
**POST** `/vendors/:id/kyc/reject`  
**Auth Required:** Yes (Admin with `vendors.kyc.review`)

**Request Body:**
```json
{
  "reason": "GSTIN certificate is not clear, please reupload"
}
```

---

#### 15.5.5 Suspend Vendor
**POST** `/vendors/:id/suspend`  
**Auth Required:** Yes (Admin with `vendors.kyc.review`)

**Request Body:**
```json
{
  "reason": "Multiple customer complaints"
}
```

---

#### 15.5.6 Activate Vendor
**POST** `/vendors/:id/activate`  
**Auth Required:** Yes (Admin with `vendors.kyc.review`)

**Request Body:**
```json
{
  "reason": "Issues resolved, activating account"
}
```

---

### 15.6 Customers Management

#### 15.6.1 List Customers
**GET** `/customers`  
**Auth Required:** Yes (Admin with `customers.manage`)

**Query Parameters:**
- `profileType`: individual, business
- `status`: active, suspended, deactivated
- `search`: Search by name, email, phone
- `page`, `limit`: Pagination

---

#### 15.6.2 Get Customer Detail
**GET** `/customers/:id`  
**Auth Required:** Yes (Admin with `customers.manage`)

---

#### 15.6.3 Suspend Customer
**POST** `/customers/:id/suspend`  
**Auth Required:** Yes (Admin with `customers.manage`)

---

#### 15.6.4 Activate Customer
**POST** `/customers/:id/activate`  
**Auth Required:** Yes (Admin with `customers.manage`)

---

### 15.7 Background Jobs Monitor

#### 15.7.1 List Jobs
**GET** `/jobs`  
**Auth Required:** Yes (Admin with `dlp.manage`)

**Response:**
```json
{
  "success": true,
  "data": {
    "jobs": [
      {
        "id": 123,
        "jobName": "dlp_expiry_check",
        "status": "completed",
        "lastRunAt": "2026-12-15T00:00:00Z",
        "nextRunAt": "2026-12-16T00:00:00Z",
        "duration": 1250
      }
    ]
  }
}
```

---

#### 15.7.2 Retry Failed Job
**POST** `/jobs/:id/retry`  
**Auth Required:** Yes (Admin with `dlp.manage`)

---

#### 15.7.3 Run Job Now
**POST** `/jobs/:jobName/run`  
**Auth Required:** Yes (Admin with `dlp.manage`)

**Request Body:**
```json
{
  "jobName": "amc_visit_reminder"
}
```

---

## 16. Config & Public APIs

**Base Path:** `/api/v1/public` and `/api/v1/admin/config`

### 16.1 Public Config APIs

**Base Path:** `/api/v1/public`  
**Auth Required:** No

#### 16.1.1 Get Public Settings
**GET** `/settings`

**Response:**
```json
{
  "success": true,
  "data": {
    "platformName": "Solar Marketplace",
    "platformFees": {
      "bidUnlockFee": 500,
      "requirementFee": 0
    },
    "paymentGateway": "razorpay",
    "supportPhone": "+919876543210",
    "supportEmail": "support@example.com",
    "dlpDurationMonths": 12,
    "reviewEditWindowDays": 7,
    "minBidAmount": 10000
  }
}
```

---

#### 16.1.2 Get Categories
**GET** `/categories`

**Query Parameters:**
- `active`: true (show only active)
- `parent`: Filter by parent category

**Response:**
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": 1,
        "name": "Solar Rooftop",
        "slug": "solar-rooftop",
        "description": "Residential and commercial rooftop solar installations",
        "icon": "https://...",
        "isActive": true,
        "displayOrder": 1
      }
    ]
  }
}
```

---

#### 16.1.3 Get Banners
**GET** `/banners`

**Query Parameters:**
- `position`: home_hero, home_featured, dashboard_top
- `active`: true

**Response:**
```json
{
  "success": true,
  "data": {
    "banners": [
      {
        "id": 1,
        "title": "Get Solar Today",
        "imageUrl": "https://...",
        "linkUrl": "/post-requirement",
        "position": "home_hero",
        "displayOrder": 1
      }
    ]
  }
}
```

---

#### 16.1.4 Get Learn More Content
**GET** `/learn-more/:slug`

**Response:**
```json
{
  "success": true,
  "data": {
    "slug": "how-it-works",
    "title": "How It Works",
    "content": "<html content>",
    "updatedAt": "2026-12-01T00:00:00Z"
  }
}
```

---

#### 16.1.5 Get CMS Page
**GET** `/pages/:slug`

**Response:**
```json
{
  "success": true,
  "data": {
    "slug": "about-us",
    "title": "About Us",
    "content": "<html content>",
    "metaTitle": "About Us - Solar Marketplace",
    "metaDescription": "Learn about our solar marketplace"
  }
}
```

---

#### 16.1.6 Get Milestone Templates
**GET** `/milestone-templates`

**Response:**
```json
{
  "success": true,
  "data": {
    "templates": [
      {
        "id": 1,
        "categoryId": 1,
        "categoryName": "Solar Rooftop",
        "milestones": [
          {
            "title": "Site Survey",
            "percentage": 10
          },
          {
            "title": "Material Procurement",
            "percentage": 30
          },
          {
            "title": "Installation",
            "percentage": 40
          },
          {
            "title": "Testing & Commissioning",
            "percentage": 20
          }
        ]
      }
    ]
  }
}
```

---

#### 16.1.7 Get Locations
**GET** `/locations`

**Response:**
```json
{
  "success": true,
  "data": {
    "states": [
      {
        "name": "Maharashtra",
        "cities": ["Mumbai", "Pune", "Nagpur", "Thane"]
      },
      {
        "name": "Karnataka",
        "cities": ["Bangalore", "Mysore", "Hubli"]
      }
    ]
  }
}
```

---

### 16.2 Admin Config APIs

**Base Path:** `/api/v1/admin/config`  
**Auth Required:** Yes (Admin with `config.manage`)

#### 16.2.1 Settings Management

**GET** `/settings` - Get all settings  
**PUT** `/settings/:setting_key` - Update setting

**Update Setting Request:**
```json
{
  "value": "500"
}
```

---

#### 16.2.2 Categories Management

**GET** `/categories` - List all categories  
**POST** `/categories` - Create category  
**PUT** `/categories/:id` - Update category  
**DELETE** `/categories/:id` - Delete category

**Create Category Request:**
```json
{
  "name": "Solar Water Heater",
  "slug": "solar-water-heater",
  "description": "Solar water heating systems",
  "icon": "https://...",
  "isActive": true,
  "displayOrder": 5
}
```

---

#### 16.2.3 Banners Management

**GET** `/banners` - List all banners  
**POST** `/banners` - Create banner  
**PUT** `/banners/:id` - Update banner  
**DELETE** `/banners/:id` - Delete banner

**Create Banner Request:**
```json
{
  "title": "New Year Offer",
  "imageUrl": "https://...",
  "linkUrl": "/offers",
  "position": "home_hero",
  "isActive": true,
  "displayOrder": 1,
  "startDate": "2027-01-01",
  "endDate": "2027-01-31"
}
```

---

#### 16.2.4 Learn More Management

**GET** `/learn-more` - List all learn more pages  
**PUT** `/learn-more/:slug` - Update learn more page

---

#### 16.2.5 CMS Pages Management

**GET** `/pages` - List all pages  
**PUT** `/pages/:slug` - Update page

---

#### 16.2.6 Notification Templates

**GET** `/notification-templates` - List all templates  
**PUT** `/notification-templates/:template_key` - Update template

---

#### 16.2.7 Milestone Templates

**GET** `/milestone-templates` - List all milestone templates  
**PUT** `/milestone-templates/:id` - Update milestone template

---

## 17. Reports APIs

**Base Path:** `/api/v1/reports`  
**Auth Required:** Yes (Admin with `reports.view`)

All report endpoints support these common query parameters:
- `fromDate`: Start date (YYYY-MM-DD)
- `toDate`: End date (YYYY-MM-DD)
- `format`: json, csv, excel
- `page`, `limit`: Pagination (for JSON)

### 17.1 Marketplace Reports

#### 17.1.1 Customers Report
**GET** `/customers`

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalCustomers": 1250,
      "newCustomers": 85,
      "activeCustomers": 980,
      "repeatCustomers": 320
    },
    "customers": [ ... ],
    "charts": {
      "registrationTrend": [ ... ],
      "byState": [ ... ]
    }
  }
}
```

---

#### 17.1.2 Vendors Report
**GET** `/vendors`

#### 17.1.3 Requirements Report
**GET** `/requirements`

#### 17.1.4 Projects Report
**GET** `/projects`

#### 17.1.5 DLP & AMC Report
**GET** `/dlp-amc`

#### 17.1.6 Platform Usage Report
**GET** `/platform-usage`

---

### 17.2 Finance Reports

**Additional Permission:** `payments.verify` or `settlements.release`

#### 17.2.1 Payments Report
**GET** `/payments`  
**Permission:** `payments.verify`

#### 17.2.2 Settlements Report
**GET** `/settlements`  
**Permission:** `settlements.release`

#### 17.2.3 GST Report
**GET** `/gst`  
**Permission:** `payments.verify`

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalGSTCollected": 2250000,
      "cgst": 1125000,
      "sgst": 1125000,
      "igst": 0
    },
    "transactions": [
      {
        "invoiceNumber": "INV-2027-00123",
        "date": "2027-01-15",
        "customerName": "John Doe",
        "gstin": "27AABCU9603R1ZM",
        "taxableAmount": 285000,
        "cgst": 25650,
        "sgst": 25650,
        "totalAmount": 336300
      }
    ]
  }
}
```

---

## 18. Notifications APIs

**Base Path:** `/api/v1/notifications`  
**Auth Required:** Yes

### 18.1 Get Notifications
**GET** `/`

**Query Parameters:**
- `type`: system, requirement, bid, project, payment, chat
- `read`: true, false
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": 123,
        "type": "bid",
        "title": "New bid received",
        "message": "You received a new bid on your requirement",
        "data": {
          "requirementId": 456,
          "bidId": 789
        },
        "isRead": false,
        "createdAt": "2026-12-15T10:00:00Z"
      }
    ],
    "unreadCount": 5,
    "pagination": { ... }
  }
}
```

---

### 18.2 Mark Notification as Read
**PATCH** `/:id/read`

---

### 18.3 Mark All as Read
**PATCH** `/read-all`

---

### 18.4 Get Notification Preferences
**GET** `/preferences`

**Response:**
```json
{
  "success": true,
  "data": {
    "emailNotifications": true,
    "smsNotifications": true,
    "pushNotifications": false,
    "channels": {
      "requirements": {
        "email": true,
        "sms": true,
        "push": false
      },
      "bids": {
        "email": true,
        "sms": false,
        "push": false
      },
      "projects": {
        "email": true,
        "sms": true,
        "push": true
      }
    }
  }
}
```

---

### 18.5 Update Notification Preferences
**PUT** `/preferences`

**Request Body:**
```json
{
  "emailNotifications": true,
  "smsNotifications": false,
  "channels": {
    "requirements": {
      "email": true,
      "sms": false
    }
  }
}
```

---

## 19. Ads Management APIs

**Base Path:** `/api/v1/ads`

### 19.1 Public Ads

#### 19.1.1 Get Active Ads
**GET** `/active`  
**Auth Required:** No

**Query Parameters:**
- `placement`: homepage, dashboard, requirement_list
- `userRole`: customer, vendor
- `limit`: Number of ads

**Response:**
```json
{
  "success": true,
  "data": {
    "ads": [
      {
        "id": 1,
        "title": "Premium Solar Panels",
        "description": "Get 20% off on premium panels",
        "imageUrl": "https://...",
        "linkUrl": "https://...",
        "placement": "homepage"
      }
    ]
  }
}
```

---

### 19.2 Admin Ads Management

**Auth Required:** Yes (Admin with `ads.manage`)

#### 19.2.1 Ad Slots Management

**GET** `/admin/slots` - List ad slots  
**POST** `/admin/slots` - Create ad slot  
**PUT** `/admin/slots/:id` - Update ad slot  
**DELETE** `/admin/slots/:id` - Delete ad slot

---

#### 19.2.2 Ad Campaigns Management

**GET** `/admin/campaigns` - List campaigns  
**POST** `/admin/campaigns` - Create campaign  
**PUT** `/admin/campaigns/:id` - Update campaign  
**PATCH** `/admin/campaigns/:id/status` - Update campaign status  
**DELETE** `/admin/campaigns/:id` - Delete campaign

**Create Campaign Request:**
```json
{
  "slotId": 1,
  "title": "Premium Solar Panels",
  "description": "Get 20% off",
  "imageUrl": "https://...",
  "linkUrl": "https://...",
  "startDate": "2027-01-01",
  "endDate": "2027-01-31",
  "isActive": true,
  "targetAudience": {
    "roles": ["customer"],
    "states": ["Maharashtra", "Karnataka"]
  }
}
```

---

## 20. File Management APIs

**Base Path:** `/api/v1/files`  
**Auth Required:** Yes

### 20.1 Get File
**GET** `/:folder/:filename`

Authenticated file download with access control.

**Supported Folders:**
- `kyc` - KYC documents
- `dlp` - DLP attachments
- `amc` - AMC documents
- `avatars` - User avatars
- `requirements` - Requirement files
- `bids` - Bid documents
- `agreements` - Project agreements
- `projects` - Project documents
- `chat` - Chat attachments
- `payments` - Payment proofs
- `invoices` - Invoice PDFs
- `reviews` - Review photos
- `issues` - Issue attachments
- `support` - Support ticket attachments
- `b2b` - B2B files

**Example:**
```
GET /api/v1/files/kyc/vendor_789_gstin.pdf
Authorization: Bearer <token>
```

**Response:**
- Success: File stream (image/document)
- Error 403: Forbidden (not authorized)
- Error 404: File not found

---

## Error Codes

| Code | Message | Description |
|------|---------|-------------|
| 400 | Bad Request | Invalid request parameters |
| 401 | Unauthorized | Missing or invalid authentication token |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Resource conflict (e.g., duplicate) |
| 422 | Unprocessable Entity | Validation failed |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error |
| 503 | Service Unavailable | Service temporarily unavailable |

---

## Rate Limiting

- **Auth endpoints:** 10 requests/minute per IP
- **Customer/Vendor endpoints:** 20 requests/minute per IP
- **Other endpoints:** Standard rate limiting applies

---

## File Upload Limits

- **Images:** Max 2MB (avatars), 10MB (others)
- **Documents:** Max 10MB
- **Multiple files:** Max 10 files per request (varies by endpoint)

**Supported formats:**
- Images: jpg, jpeg, png, gif, webp
- Documents: pdf, doc, docx, xls, xlsx

---

## Pagination

Standard pagination parameters:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 100)

Pagination response format:
```json
{
  "pagination": {
    "currentPage": 1,
    "totalPages": 10,
    "totalCount": 95,
    "perPage": 10,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

## Webhooks

### Payment Gateway Webhook
**POST** `/api/v1/payments/webhook`

Handles payment gateway callbacks (e.g., Razorpay).

---

## Health Check

**GET** `/api/v1/health`

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "up",
    "db": "connected",
    "env": "production",
    "time": "2026-12-15T10:00:00Z"
  }
}
```

---

## Notes

1. All timestamps are in ISO 8601 format (UTC)
2. Currency amounts are in smallest unit (paise for INR)
3. Phone numbers must include country code (+91 for India)
4. File URLs are temporary signed URLs (expire after 1 hour)
5. Admin permissions are hierarchical (super_admin has all permissions)
6. Some endpoints support both customer and vendor roles (behavior differs)
7. Project codes are unique identifiers (format: PRJ-YYYY-NNNNNN)
8. All POST/PUT/PATCH endpoints with files use multipart/form-data
9. Query parameters are case-insensitive
10. Date filters are inclusive (fromDate and toDate both included)

---

**End of API Documentation**
