// swagger.js — Drop this file into: sostudyserver/src/config/swagger.js
import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "SoStudy API",
      version: "1.0.0",
      description:
        "Complete REST API documentation for the SoStudy learning platform. " +
        "Covers authentication, student/teacher flows, AI features, payments, and admin management.",
      contact: {
        name: "SoStudy Dev Team",
      },
    },
    servers: [
      {
        url: "http://localhost:8080/api/v1",
        description: "Local Development",
      },
      {
        url: "https://your-production-domain.com/api/v1",
        description: "Production",
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "JWT token obtained from /login or /login/teacher",
        },
        AdminBearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "JWT token obtained from /admin/login",
        },
      },
      schemas: {
        ApiResponse: {
          type: "object",
          properties: {
            status: { type: "integer", example: 200 },
            success: { type: "boolean", example: true },
            message: { type: "string", example: "Success" },
            data: { type: "object" },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: {
            status: { type: "integer", example: 400 },
            success: { type: "boolean", example: false },
            errors: {
              type: "array",
              items: { type: "string" },
            },
          },
        },
        User: {
          type: "object",
          properties: {
            _id: { type: "string" },
            username: { type: "string" },
            email: { type: "string", format: "email" },
            role: { type: "string", enum: ["student", "teacher"] },
            status: {
              type: "string",
              enum: ["draft", "active", "deleted", "deactivated"],
            },
            isTrialActive: { type: "boolean" },
            trialEndDate: { type: "string", format: "date-time" },
            isPremiumAiActive: { type: "boolean" },
            isSubscriptionActive: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        StudentProfile: {
          type: "object",
          properties: {
            _id: { type: "string" },
            userID: { $ref: "#/components/schemas/User" },
            studentFirstName: { type: "string" },
            studentLastName: { type: "string" },
            parentFirstName: { type: "string" },
            parentLastName: { type: "string" },
            school: { type: "object" },
            grade: { type: "object" },
            state: { type: "object" },
            premium: {
              type: "string",
              enum: ["none", "pending", "approved", "rejected"],
            },
            referral: { type: "string" },
          },
        },
        TeacherProfile: {
          type: "object",
          properties: {
            _id: { type: "string" },
            userID: { $ref: "#/components/schemas/User" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            subjects: { type: "array", items: { type: "object" } },
            state: { type: "object" },
            gender: { type: "string" },
          },
        },
        LoginRequest: {
          type: "object",
          required: ["username", "password"],
          properties: {
            username: {
              type: "string",
              description: "Username or email address",
            },
            password: { type: "string", format: "password" },
          },
        },
        LoginResponse: {
          type: "object",
          properties: {
            token: { type: "string" },
            data: { $ref: "#/components/schemas/StudentProfile" },
            status: { type: "string" },
          },
        },
      },
    },
    tags: [
      {
        name: "Auth",
        description: "Registration and login for students and teachers",
      },
      {
        name: "User",
        description: "Password management, notifications, validation",
      },
      {
        name: "Student",
        description: "Student profile, classwork, meetings, chats, documents",
      },
      {
        name: "Teacher",
        description: "Teacher profile, meetings, chats, sick notes, documents",
      },
      { name: "Admin - Auth", description: "Admin login and password reset" },
      { name: "Admin - Users", description: "User management and approval" },
      {
        name: "Admin - Content",
        description: "Grades, schools, states, subjects management",
      },
      {
        name: "Admin - Settings",
        description: "Privacy policy, data protection, login slider",
      },
      {
        name: "Admin - Connect",
        description: "Group management and student-teacher assignments",
      },
      {
        name: "Payment",
        description: "Stripe payment intents, subscriptions, and methods",
      },
      {
        name: "AI",
        description:
          "Flashcards, exam simulation, analytics, and AI learning tools",
      },
      {
        name: "Global",
        description: "Public endpoints for lookups (schools, grades, subjects)",
      },
    ],
  },
  // Scan all route files for @swagger JSDoc comments
  apis: ["./src/routes/*.js", "./src/controllers/**/*.js"],
};

export const swaggerSpec = swaggerJsdoc(options);
