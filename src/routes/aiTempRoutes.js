import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { getUserData } from "../controllers/ai/tempControllers.js";
import {
  getTodoForStudent, getTodos,
} from "../controllers/ai/todoControllers.js";

const router = Router();

/**
 * @swagger
 * /ai/get-user:
 *   get:
 *     tags: [AI]
 *     summary: Get AI user data (unauthenticated fallback - SECURITY RISK)
 *     description: >
 *       **⚠️ Security Warning:** This endpoint exists in aiTempRoutes and is mounted BEFORE
 *       the auth-protected aiRoutes. It bypasses AI access middleware. These routes
 *       should be removed or properly secured.
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: User data returned }
 *       401: { description: Unauthorized }
 */
router.get("/get-user", authMiddleware, getUserData);

/**
 * @swagger
 * /ai/todos:
 *   get:
 *     tags: [AI]
 *     summary: Get all todos (unauthenticated fallback - SECURITY RISK)
 *     description: >
 *       **⚠️ Security Warning:** This route in aiTempRoutes has NO authentication.
 *       Any user can access this endpoint without a valid token.
 *     responses:
 *       200: { description: List of todos — publicly accessible }
 */
router.get("/todos", getTodos);

/**
 * @swagger
 * /ai/todos/{id}:
 *   get:
 *     tags: [AI]
 *     summary: Get todos for a student (unauthenticated fallback - SECURITY RISK)
 *     description: >
 *       **⚠️ Security Warning:** This route in aiTempRoutes has NO authentication.
 *       Student todos are publicly accessible via this endpoint.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Student todos — publicly accessible }
 */
router.get("/todos/:id", getTodoForStudent);

export default router;
