# ZeroBills Solar Backend API

Production-ready Node.js & Express MVC Backend using MySQL and JWT authentication.

---

## 📁 Architecture Overview (MVC)

```
backend/
├── database/
│   └── schema.sql              # MySQL schema (users, profiles, sessions, otp)
├── src/
│   ├── config/
│   │   ├── db.js               # MySQL2 connection pool
│   │   └── initDb.js           # Schema loader & auto-initializer
│   ├── controllers/
│   │   ├── authController.js   # Login, Register, OTP request & verify, Logout
│   │   └── userController.js   # User & profile management
│   ├── models/
│   │   ├── userModel.js        # User database operations & queries
│   │   ├── sessionModel.js     # Token session management
│   │   └── otpModel.js         # OTP creation & verification
│   ├── views/
│   │   └── authView.js         # Standardized JSON response formatting
│   ├── middlewares/
│   │   └── authMiddleware.js   # JWT authentication & session verification
│   ├── routes/
│   │   ├── authRoutes.js       # /api/auth routes
│   │   └── userRoutes.js       # /api/users routes
│   ├── utils/
│   │   └── authHelper.js       # bcrypt hashing & JWT token generation
│   └── server.js               # Express application entrypoint
├── .env.example                # Environment variables template
├── .env                        # Local environment variables
└── package.json
```

---

## 🛠️ Prerequisites & Setup

1. **MySQL Server**: Ensure MySQL or MariaDB (e.g., via XAMPP, WampServer, or native MySQL) is running on port `3306`.
2. **Environment Configuration**: Check `.env` and verify credentials:
   ```env
   PORT=5174
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=zerobill_solar
   JWT_SECRET=your_jwt_secret_key
   ```
3. **Database Creation**: If needed, import `database/schema.sql` into MySQL, or the backend will attempt automatic initialization on boot.

---

## 🚀 Running the Server

Inside the `backend/` directory:

```bash
# Run in development mode (with auto-restart)
npm run dev

# Or run in production mode
npm start
```

Server will run on `http://localhost:5174`.

---

## 🔌 API Endpoints Reference

### 1. Authentication (`/api/auth`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new user with email, phone, and password | No |
| `POST` | `/api/auth/login` | Login with email/phone and password | No |
| `POST` | `/api/auth/otp/request` | Request 6-digit OTP for phone/email verification | No |
| `POST` | `/api/auth/otp/verify` | Verify OTP and authenticate (auto-creates account if new) | No |
| `GET` | `/api/auth/me` | Fetch currently logged in user profile | **Yes** (Bearer Token) |
| `POST` | `/api/auth/logout` | Invalidate current session | **Yes** (Bearer Token) |

### 2. User Profile (`/api/users`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `PUT` | `/api/users/profile` | Update user profile, contact info, KYC & company details | **Yes** (Bearer Token) |

### 3. Health Check

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Check if backend service is running |

---

## 🔐 Security Features Implemented

- **Password Hashing**: Bcrypt with salt rounds.
- **Tokens & Sessions**: Signed JSON Web Tokens (JWT) stored in a `user_sessions` table for session invalidation and audit.
- **Protected Endpoints**: Header `Authorization: Bearer <token>` validated through middleware.
- **Security Headers & CORS**: `helmet` and `cors` configured for React frontend (`http://localhost:5173`).
