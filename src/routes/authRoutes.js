// ============================================================
// src/routes/authRoutes.js  — WITH SWAGGER ANNOTATIONS
// Replace your existing authRoutes.js with this file
// ============================================================
import { Router } from "express";
import {
  register,
  login,
  verifyOtp,
  resendOtp,
  sendRegisterOTP,
  verifyReferralCode,
  teacherSignup,
  upgradePremium,
  teacherLogin,
} from "../controllers/authControllers.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { fileUpload } from "../middlewares/fileHandler.js";
import { fileValidator } from "../middlewares/fileExtendSignup.js";
import { validationMiddleware } from "../middlewares/validationMiddlewares.js";
import { teacherSignupSchema } from "../utils/validationSchemas.js";
import { emailValidationMiddleware } from "../middlewares/emailValidationMiddleware.js";
import { parseSubjects } from "../middlewares/index.js";

const router = Router();

/**
 * @swagger
 * /register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new student
 *     description: Creates a new student account. Requires OTP verification before registration.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, email, password, role, studentFirstName, studentLastName, parentFirstName, parentLastName, phone, state, school, grade, registerAs, countryCode, referralSources, referral, isReferral, otp, subjects, deviceId]
 *             properties:
 *               username:       { type: string, example: "john_doe" }
 *               email:          { type: string, format: email, example: "john@example.com" }
 *               password:       { type: string, format: password, example: "SecurePass123!" }
 *               role:           { type: string, enum: [student], example: "student" }
 *               studentFirstName: { type: string, example: "John" }
 *               studentLastName:  { type: string, example: "Doe" }
 *               parentFirstName:  { type: string, example: "Jane" }
 *               parentLastName:   { type: string, example: "Doe" }
 *               phone:          { type: string, example: "1234567890" }
 *               state:          { type: string, example: "60f1b2c3d4e5f6a7b8c9d0e1" }
 *               school:         { type: string, example: "60f1b2c3d4e5f6a7b8c9d0e2" }
 *               grade:          { type: string, example: "60f1b2c3d4e5f6a7b8c9d0e3" }
 *               registerAs:     { type: string, enum: [student, parent], example: "student" }
 *               countryCode:    { type: string, example: "+49" }
 *               referralSources: { type: array, items: { type: string }, example: ["social_media"] }
 *               referral:       { type: string, example: "ABC123" }
 *               isReferral:     { type: boolean, example: false }
 *               otp:            { type: string, example: "123456" }
 *               subjects:       { type: array, items: { type: string }, example: ["60f1b2c3d4e5f6a7b8c9d0e4"] }
 *               deviceId:       { type: string, example: "device_abc123" }
 *     responses:
 *       201:
 *         description: Student registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         token: { type: string }
 *                         data:  { $ref: '#/components/schemas/StudentProfile' }
 *       400: { description: Validation error or invalid OTP }
 *       409: { description: Email or username already exists }
 *       500: { description: Internal server error }
 */
router.post("/register", register);

/**
 * @swagger
 * /login:
 *   post:
 *     tags: [Auth]
 *     summary: Student login
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/LoginResponse'
 *       400: { description: Invalid credentials }
 */
router.post("/login", login);

/**
 * @swagger
 * /login/teacher:
 *   post:
 *     tags: [Auth]
 *     summary: Teacher login
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful — returns teacher-specific JWT
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         token: { type: string }
 *                         data:  { $ref: '#/components/schemas/TeacherProfile' }
 *       400: { description: Invalid credentials }
 */
router.post("/login/teacher", teacherLogin);

/**
 * @swagger
 * /verify-otp:
 *   post:
 *     tags: [Auth]
 *     summary: Verify OTP code
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [otp, purpose]
 *             properties:
 *               otp:     { type: string, example: "123456" }
 *               purpose: { type: string, enum: [signup, forget-password], example: "forget-password" }
 *     responses:
 *       200:
 *         description: OTP verified. Returns forgetPasswordToken when purpose is forget-password.
 *       400: { description: Invalid or expired OTP }
 *       401: { description: Unauthorized }
 */
router.post("/verify-otp", authMiddleware, verifyOtp);

/**
 * @swagger
 * /resend-otp:
 *   post:
 *     tags: [Auth]
 *     summary: Resend OTP to authenticated user's email
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [purpose]
 *             properties:
 *               purpose: { type: string, enum: [signup, forget-password] }
 *     responses:
 *       200: { description: OTP sent successfully }
 *       401: { description: Unauthorized }
 */
router.post("/resend-otp", authMiddleware, resendOtp);

/**
 * @swagger
 * /send-register-otp:
 *   post:
 *     tags: [Auth]
 *     summary: Send OTP to email before registration
 *     description: Validates that the email is not already registered, then sends a signup OTP.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email, example: "new@example.com" }
 *     responses:
 *       200: { description: OTP sent to email }
 *       409: { description: Email already registered }
 */
router.post("/send-register-otp", sendRegisterOTP);

/**
 * @swagger
 * /verify-referral:
 *   post:
 *     tags: [Auth]
 *     summary: Validate a referral code before registration
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [referral]
 *             properties:
 *               referral: { type: string, example: "XY7Z9A" }
 *     responses:
 *       200: { description: Referral code is valid }
 *       400: { description: Invalid referral code }
 */
router.post("/verify-referral", verifyReferralCode);

/**
 * @swagger
 * /register/teacher:
 *   post:
 *     tags: [Auth]
 *     summary: Teacher registration (application submission)
 *     description: Submits a teacher application. Requires file uploads for qualifications and resume. Pending admin approval.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [firstname, lastname, email, phone, countryCode, state, gender, subjects]
 *             properties:
 *               firstname:      { type: string }
 *               lastname:       { type: string }
 *               email:          { type: string, format: email }
 *               countryCode:    { type: string, example: "+49" }
 *               phone:          { type: string }
 *               street:         { type: string }
 *               city:           { type: string }
 *               address:        { type: string }
 *               zipCode:        { type: string }
 *               state:          { type: string }
 *               gender:         { type: string, enum: [male, female, other] }
 *               subjects:       { type: string, description: "JSON array of subject IDs" }
 *               qualifications: { type: string, format: binary, description: "Qualification documents" }
 *               resume:         { type: string, format: binary, description: "Resume/CV file" }
 *     responses:
 *       201: { description: Application submitted successfully, pending admin approval }
 *       400: { description: Validation error }
 *       409: { description: Email already exists }
 */
router.post(
  "/register/teacher",
  parseSubjects,
  validationMiddleware(teacherSignupSchema),
  emailValidationMiddleware,
  fileValidator,
  fileUpload("teacher"),
  teacherSignup,
);

/**
 * @swagger
 * /upgrade-premium:
 *   post:
 *     tags: [Auth]
 *     summary: Submit student premium upgrade request
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [subjects]
 *             properties:
 *               subjects:
 *                 type: array
 *                 items: { type: string }
 *                 description: Array of subject IDs for premium subscription
 *                 example: ["60f1b2c3d4e5f6a7b8c9d0e4"]
 *     responses:
 *       200: { description: Premium upgrade request submitted }
 *       401: { description: Unauthorized }
 *       404: { description: Student not found }
 *       409: { description: Already premium or request already submitted }
 */
router.post("/upgrade-premium", authMiddleware, upgradePremium);

export default router;
