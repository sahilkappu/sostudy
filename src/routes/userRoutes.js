import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import {
  changePassword,
  forgetPassword,
  notifications,
  resetPassword,
  updateFcmToken,
  validateEmail,
  validateUsername,
} from "../controllers/userControllers.js";
import User from "../models/userModel.js";

const router = Router();

/**
 * @swagger
 * /user/notifications:
 *   put:
 *     tags: [User]
 *     summary: Update notification preferences for the authenticated user
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               pushNotifications: { type: boolean }
 *               emailNotifications: { type: boolean }
 *     responses:
 *       200: { description: Notification preferences updated }
 *       401: { description: Unauthorized }
 */
router.put("/notifications", authMiddleware, notifications);

/**
 * @swagger
 * /user/reset-password:
 *   put:
 *     tags: [User]
 *     summary: Reset password using forgetPasswordToken (after OTP verification)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [password, confirmPassword]
 *             properties:
 *               password: { type: string, format: password, example: "NewPass123!" }
 *               confirmPassword: { type: string, format: password }
 *     responses:
 *       200: { description: Password reset successfully }
 *       400: { description: Passwords do not match or invalid token }
 *       401: { description: Unauthorized }
 */
router.put("/reset-password", authMiddleware, resetPassword);

/**
 * @swagger
 * /user/change-password:
 *   put:
 *     tags: [User]
 *     summary: Change password (authenticated — requires current password)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string, format: password }
 *               newPassword: { type: string, format: password }
 *     responses:
 *       200: { description: Password changed }
 *       400: { description: Incorrect current password }
 *       401: { description: Unauthorized }
 */
router.put("/change-password", authMiddleware, changePassword);

/**
 * @swagger
 * /user/update-fcm-token:
 *   put:
 *     tags: [User]
 *     summary: Update the Firebase Cloud Messaging (FCM) token for push notifications
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fcmToken]
 *             properties:
 *               fcmToken: { type: string, description: "Firebase device token" }
 *               deviceId: { type: string }
 *     responses:
 *       200: { description: FCM token updated }
 *       401: { description: Unauthorized }
 */
router.put("/update-fcm-token", authMiddleware, updateFcmToken);

/**
 * @swagger
 * /user/validate-email:
 *   post:
 *     tags: [User]
 *     summary: Check if an email address is already registered
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200: { description: Email is available }
 *       409: { description: Email already registered }
 */
router.post("/validate-email", validateEmail);

/**
 * @swagger
 * /user/forget-password:
 *   post:
 *     tags: [User]
 *     summary: Initiate password reset — sends OTP to user's email
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: OTP sent — returns a temporary JWT for OTP verification flow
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
 *                         token: { type: string, description: "Temporary JWT for OTP verification" }
 *       404: { description: Email not found }
 */
router.post("/forget-password", forgetPassword);

/**
 * @swagger
 * /user/validate-username:
 *   post:
 *     tags: [User]
 *     summary: Check if a username is already taken
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username]
 *             properties:
 *               username: { type: string }
 *     responses:
 *       200: { description: Username is available }
 *       409: { description: Username already taken }
 */
router.post("/validate-username", validateUsername);

export default router;
