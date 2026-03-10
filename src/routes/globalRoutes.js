import { Router } from "express";
import {
  getSchools, getStates, getGrades, getSubjects, getSubjectsForStudent,
  getMappedSchoolsGlobal, getAiSubjects, getAllPagesData, getPlansList,
} from "../controllers/globalControllers.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { updateOnlineStatus } from "../controllers/student/profileControllers.js";

const router = Router();

/**
 * @swagger
 * /get-schools:
 *   get:
 *     tags: [Global]
 *     summary: Get all schools (public)
 *     responses:
 *       200:
 *         description: List of all schools
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           _id: { type: string }
 *                           name: { type: string }
 *                           image: { type: string }
 */
router.get("/get-schools", getSchools);

/**
 * @swagger
 * /get-grades/{schoolId}:
 *   get:
 *     tags: [Global]
 *     summary: Get grades for a specific school (public)
 *     parameters:
 *       - in: path
 *         name: schoolId
 *         required: true
 *         schema: { type: string }
 *         description: School ID to get grades for
 *     responses:
 *       200: { description: List of grades for the school }
 *       404: { description: School not found }
 */
router.get("/get-grades/:schoolId", getGrades);

/**
 * @swagger
 * /get-states:
 *   get:
 *     tags: [Global]
 *     summary: Get all states (public)
 *     responses:
 *       200: { description: List of states }
 */
router.get("/get-states", getStates);

/**
 * @swagger
 * /get-subjects:
 *   get:
 *     tags: [Global]
 *     summary: Get all subjects (public)
 *     responses:
 *       200: { description: List of all subjects }
 */
router.get("/get-subjects", getSubjects);

/**
 * @swagger
 * /get-all-subjects:
 *   post:
 *     tags: [Global]
 *     summary: Get subjects filtered for a student (by grade/school)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               gradeId: { type: string }
 *               schoolId: { type: string }
 *     responses:
 *       200: { description: Filtered subjects list }
 */
router.post("/get-all-subjects", getSubjectsForStudent);

/**
 * @swagger
 * /get-mapped-schools/{id}:
 *   get:
 *     tags: [Global]
 *     summary: Get mapped schools for a state (public)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: State ID
 *     responses:
 *       200: { description: Mapped schools for the state }
 */
router.get("/get-mapped-schools/:id", getMappedSchoolsGlobal);

/**
 * @swagger
 * /get-ai-subjects:
 *   get:
 *     tags: [Global]
 *     summary: Get AI-enabled subjects for the authenticated student
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of AI-enabled subjects }
 *       401: { description: Unauthorized }
 */
router.get("/get-ai-subjects", authMiddleware, getAiSubjects);

/**
 * @swagger
 * /get-pages:
 *   get:
 *     tags: [Global]
 *     summary: Get all static page data (privacy policy, data protection, etc.)
 *     responses:
 *       200: { description: All static pages data }
 */
router.get("/get-pages", getAllPagesData);

/**
 * @swagger
 * /get-plans:
 *   get:
 *     tags: [Global]
 *     summary: Get available subscription plans
 *     responses:
 *       200:
 *         description: List of subscription plans
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           _id: { type: string }
 *                           name: { type: string }
 *                           price: { type: number }
 *                           interval: { type: string, enum: [month, year] }
 */
router.get("/get-plans", getPlansList);

/**
 * @swagger
 * /update-online-status:
 *   put:
 *     tags: [Global]
 *     summary: Update the authenticated user's online status
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [isOnline]
 *             properties:
 *               isOnline: { type: boolean }
 *     responses:
 *       200: { description: Online status updated }
 *       401: { description: Unauthorized }
 */
router.put("/update-online-status", authMiddleware, updateOnlineStatus);

export default router;
