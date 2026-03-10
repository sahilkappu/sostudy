# SoStudy Server

> **Online tutoring & AI-powered learning platform** — Node.js REST API backend

SoStudy connects students with verified teachers for personalised, subject-specific education. The platform handles everything from scheduling Zoom sessions and real-time chat to Stripe subscriptions and AI-generated flashcards — all through a single Express.js API.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [User Roles](#user-roles)
- [Core Features](#core-features)
- [Background Jobs](#background-jobs)
- [Scripts](#scripts)

---

## Overview

The platform serves three user roles:

| Role        | Description                                                                         |
| ----------- | ----------------------------------------------------------------------------------- |
| **Student** | Registers, subscribes via Stripe, attends Zoom sessions, uses AI study tools        |
| **Teacher** | Applies for approval, gets assigned students, runs meetings, reviews homework       |
| **Admin**   | Approves users, manages content, connects students to teachers, configures platform |

All API routes are prefixed with `/api/v1`.

---

## Tech Stack

| Layer              | Technology                                                       |
| ------------------ | ---------------------------------------------------------------- |
| Runtime            | Node.js (ESM modules)                                            |
| Framework          | Express.js                                                       |
| Database           | MongoDB via Mongoose                                             |
| Authentication     | JWT — 3 separate secrets for student / teacher / admin           |
| Payments           | Stripe (payment intents, setup intents, subscriptions, webhooks) |
| Meetings           | Zoom API (OAuth Client Credentials)                              |
| File Storage       | AWS S3                                                           |
| Real-time          | Socket.IO                                                        |
| Push Notifications | Firebase Cloud Messaging (FCM)                                   |
| Email              | Nodemailer + Handlebars HTML templates                           |
| AI Features        | External AI microservice (REST)                                  |
| Scheduling         | node-cron                                                        |
| Logging            | Winston + daily rotating log files                               |
| Validation         | Joi                                                              |
| Rate Limiting      | express-rate-limit (100 req/min per IP)                          |
| API Docs           | Swagger UI (swagger-jsdoc + swagger-ui-express)                  |

---

## Project Structure

```
src/
├── config/           # DB, email, Firebase, Stripe, Swagger configs
├── constants/        # All env variables exported from one place
├── controllers/
│   ├── admin/        # Grade, school, state, subject, user, settings controllers
│   ├── student/      # Profile, classwork, meetings, chat, documents, AI, todos
│   ├── teacher/      # Profile, meetings, chat, documents, sick notes
│   └── ai/           # Flashcards, exam simulation, analytics
├── cron_jobs/        # 4 scheduled background jobs
├── helpers/          # OTP generator, form parser, validators
├── middlewares/      # Auth, file upload, validation, premium, AI access
├── models/           # 30 Mongoose schemas
├── routes/           # 9 Express router files
├── schema/           # GeoJSON schema
├── seeders/          # Superadmin seed script
├── services/         # Email, AI API client, Socket.IO, push notifications
├── template/         # 18 Handlebars email templates
├── utils/            # ApiResponse class, Winston logger, validation schemas
├── webhooks/         # Stripe webhook handlers
└── index.js          # App entry point
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB instance (local or Atlas)
- Accounts for: Stripe, Zoom, AWS S3, Firebase

### Installation

```bash
# 1. Clone the repo
git clone <repo-url>
cd sostudyserver

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Fill in all values — see Environment Variables section below

# 4. Seed the superadmin account
npm run seed:superadmin

# 5. Start the development server
npm start
```

The server starts on `http://localhost:8080` (or the port defined in `.env`).

---

## Environment Variables

Create a `.env` file in the project root. Never commit this file — use `.env.example` as a template.

### Server

```env
PORT=8080
NODE_ENV=development
FRONTEND_ORIGINS=http://localhost:3000,https://yourdomain.com
```

### Database

```env
MONGO_URL=mongodb://localhost:27017/sostudy
```

### Authentication (JWT)

```env
JWT_SECRET=your_student_jwt_secret
JWT_SECRET_TEACHER=your_teacher_jwt_secret
JWT_ADMIN_SECRET=your_admin_jwt_secret
ACCESS_TOKEN_SECRET=your_access_token_secret
REFRESH_TOKEN_SECRET=your_refresh_token_secret
```

### Email (SMTP)

```env
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=yourpassword
FROM_EMAIL=noreply@sostudy.com
FROM_NAME=SoStudy
```

### AWS S3

```env
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=your-bucket-name
```

### Zoom

```env
ZOOM_ACCOUNT_ID=your_account_id
ZOOM_CLIENT_ID=your_client_id
ZOOM_CLIENT_SECRET=your_client_secret
```

### Stripe

```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_WEBHOOK_SECRET_SUBSCRIPTION=whsec_...
STRIPE_WEBHOOK_SECRET_PAYMENT=whsec_...
STRIPE_SUBSCRIPTION_PRICE_ID=price_...
```

### Firebase (Push Notifications)

```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY_ID=your-key-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@your-project.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=your-client-id
FIREBASE_AUTH_URI=https://accounts.google.com/o/oauth2/auth
FIREBASE_TOKEN_URI=https://oauth2.googleapis.com/token
FIREBASE_AUTH_PROVIDER_X509_CERT_URL=https://www.googleapis.com/oauth2/v1/certs
FIREBASE_CLIENT_X509_CERT_URL=https://www.googleapis.com/robot/v1/metadata/x509/...
FIREBASE_UNIVERSE_DOMAIN=googleapis.com
```

### AI Microservice

```env
AI_BASE_URL=https://your-ai-service.com
AI_API_KEY=your_ai_api_key
```

### Admin

```env
SUPERADMIN_EMAIL=admin@sostudy.com
SUPERADMIN_PASSWORD=your_superadmin_password
ADMIN_RESET_PASSWORD_URL=https://admin.sostudy.com/reset-password
```

---

## API Documentation

Interactive Swagger UI is available once the server is running:

```
http://localhost:8080/api/v1/docs
```

Raw OpenAPI JSON spec:

```
http://localhost:8080/api/v1/docs.json
```

Click **Authorize** in the UI and paste your JWT to test protected endpoints directly.

### Route Groups

| Prefix             | Tag     | Description                                               |
| ------------------ | ------- | --------------------------------------------------------- |
| `/api/v1`          | Auth    | Student & teacher registration and login                  |
| `/api/v1/user`     | User    | Password management, FCM token, email/username validation |
| `/api/v1/student`  | Student | Profile, classwork, meetings, chat, documents, AI, todos  |
| `/api/v1/teacher`  | Teacher | Profile, meetings, chat, documents, sick notes            |
| `/api/v1/admin`    | Admin   | User management, content, settings, connect               |
| `/api/v1/payment`  | Payment | Stripe intents, subscriptions, payment methods            |
| `/api/v1/ai`       | AI      | Flashcards, exam simulation, analytics, learning profile  |
| `/api/v1` (global) | Global  | Public lookups — schools, grades, states, subjects, plans |

---

## User Roles

### Student Flow

```
Register (OTP email verification)
  → Free Trial (browse tutors, upload classwork, use todos)
  → Upgrade to Premium (Stripe subscription or admin approval)
  → Full Access (meetings, chat, documents, AI tools, extra lessons)
```

### Teacher Flow

```
Submit Application (POST /register/teacher with documents)
  → Admin Reviews & Approves
  → Receives one-time password by email, logs in
  → Admin assigns students per subject
  → Schedule & run Zoom meetings, review student documents
```

### Admin Flow

```
Log in at POST /admin/login
  → Approve/reject teacher applications and student premium requests
  → Connect students to teachers (per subject)
  → Manage platform content (grades, schools, states, subjects)
  → Configure settings (privacy policy, login slider, bad word filter)
  → Monitor meetings, sick notes, suggestions
```

---

## Core Features

### Meetings (Zoom)

Teacher creates a meeting record → server authenticates with Zoom via OAuth → generates join URL (student) and start URL (teacher). Supports **individual** (1-to-1) and **group** (1 teacher, up to 5 students) sessions.

### Payments (Stripe)

Three Stripe flows:

- **Payment Intent** — one-time lesson purchase
- **Setup Intent** — saves a card for future billing
- **Subscription** — recurring plan; premium activates automatically via Stripe webhook

Three separate webhook endpoints verify Stripe signatures on the raw request body before processing.

### AI Study Tools

Proxied through an external AI microservice. Requires premium AI access (`aiAccessMiddleware`).

| Tool                 | Description                                                                |
| -------------------- | -------------------------------------------------------------------------- |
| Flashcard Generation | AI creates Q&A sets from a subject topic                                   |
| Manual Flashcards    | Student-created card sets                                                  |
| Swipe Tracking       | Left = don't know, Right = know — progress tracked per card                |
| Exam Simulation      | Mock exam with scoring and explanations                                    |
| Single Answer Eval   | Real-time per-question evaluation                                          |
| Learning Profile     | AI-analysed study pattern summary                                          |
| Prognosis            | Predicts knowledge retention and recommends next topics                    |
| Analytics            | Study stats: flashcards reviewed, exams completed, scores, weekly activity |

### Chat (Socket.IO)

Real-time messaging between a premium student and their assigned teacher. Supports media uploads to S3, block, unblock, and report.

### Documents

Student uploads homework (up to 2 files) → teacher reviews, adds comment attachments, marks as answered. Student can mark as pending or complete.

### File Storage (AWS S3)

All files — profile images, classwork, documents, sick notes, chat media, subject icons — are stored on S3. The server stores the returned S3 URL in MongoDB.

---

## Background Jobs

Four cron jobs run automatically at midnight daily:

| Job                         | Status     | What It Does                                              |
| --------------------------- | ---------- | --------------------------------------------------------- |
| `StudentTrialChecker`       | ✅ Active  | Expires trials that have passed their end date            |
| `MeetingsSchedular`         | ✅ Active  | Pre-creates Zoom links for upcoming scheduled meetings    |
| `TodoAutoCompleteSchedular` | ✅ Active  | Marks overdue todos as automatically completed            |
| `DeleteInactiveAccounts`    | ⏸ Disabled | Cleans up draft accounts and expired OTPs (commented out) |

---

## Scripts

```bash
# Start server (with nodemon auto-reload)
npm start

# Seed the first superadmin account
npm run seed:superadmin
```

---

> **API Docs:** `http://localhost:8080/api/v1/docs` · **Base URL:** `/api/v1` · **Port:** `8080`
