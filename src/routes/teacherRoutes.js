import { Router } from "express";
import {
  authMiddleware, teacherAuthMiddleware,
} from "../middlewares/authMiddleware.js";
import { validationMiddleware } from "../middlewares/validationMiddlewares.js";
import { imageSchema, teacherSickNoteSchema } from "../utils/validationSchemas.js";
import { fileUpload } from "../middlewares/fileHandler.js";
import { fileParserMiddleware } from "../middlewares/parsingMiddleware.js";

import {
  getTeacherSickNotes, uploadSickNote,
} from "../controllers/teacher/sicknotesControllers.js";
import {
  createMeeting, getMeetingsById, getTeacherMeetings, startMeeting,
} from "../controllers/teacher/meetingControllers.js";
import {
  blockChat, createChat, getChats, handleMediaUpload, reportChat, unblockChat,
} from "../controllers/teacher/chatControllers.js";
import {
  getAssignedStudents, getTeacherGroups, getTeacherSubjects,
} from "../controllers/teacher/teacherControllers.js";
import {
  getDocuments, getSingleDocument, markasAnswered, uploadAttachment,
} from "../controllers/teacher/documentControllers.js";
import {
  getTeacher, updateTeacherProfileImage,
} from "../controllers/teacher/profileControllers.js";

const router = Router();

/**
 * @swagger
 * /teacher/profile:
 *   get:
 *     tags: [Teacher]
 *     summary: Get authenticated teacher's profile
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Teacher profile returned
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/TeacherProfile' }
 *       401: { description: Unauthorized }
 */
router.get("/profile", teacherAuthMiddleware, getTeacher);

/**
 * @swagger
 * /teacher/update-profile-image:
 *   put:
 *     tags: [Teacher]
 *     summary: Upload and update teacher profile image
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image: { type: string, format: binary }
 *     responses:
 *       200: { description: Profile image updated }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 */
router.put("/update-profile-image", teacherAuthMiddleware, validationMiddleware(imageSchema), fileUpload("profiles"), updateTeacherProfileImage);

/**
 * @swagger
 * /teacher/groups:
 *   get:
 *     tags: [Teacher]
 *     summary: Get groups assigned to the teacher
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of teacher's groups }
 *       401: { description: Unauthorized }
 */
router.get("/groups", teacherAuthMiddleware, getTeacherGroups);

/**
 * @swagger
 * /teacher/students:
 *   get:
 *     tags: [Teacher]
 *     summary: Get students assigned to the teacher
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of assigned students }
 *       401: { description: Unauthorized }
 */
router.get("/students", teacherAuthMiddleware, getAssignedStudents);

/**
 * @swagger
 * /teacher/subjects:
 *   get:
 *     tags: [Teacher]
 *     summary: Get subjects the teacher teaches
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of subjects }
 *       401: { description: Unauthorized }
 */
router.get("/subjects", teacherAuthMiddleware, getTeacherSubjects);

//################ Sick Note Routes #########################

/**
 * @swagger
 * /teacher/sicknote/upload:
 *   post:
 *     tags: [Teacher]
 *     summary: Upload a sick note (file upload required)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file, studentId, reason]
 *             properties:
 *               file: { type: string, format: binary }
 *               studentId: { type: string }
 *               reason: { type: string }
 *               date: { type: string, format: date }
 *     responses:
 *       201: { description: Sick note uploaded }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 */
router.post("/sicknote/upload", teacherAuthMiddleware, validationMiddleware(teacherSickNoteSchema), fileUpload("sicknotes"), uploadSickNote);

/**
 * @swagger
 * /teacher/sicknotes:
 *   get:
 *     tags: [Teacher]
 *     summary: Get all sick notes submitted by the teacher
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of sick notes }
 *       401: { description: Unauthorized }
 */
router.get("/sicknotes", teacherAuthMiddleware, getTeacherSickNotes);

//################ Meeting Routes #########################

/**
 * @swagger
 * /teacher/meetings:
 *   get:
 *     tags: [Teacher]
 *     summary: Get all meetings for the teacher
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of meetings }
 *       401: { description: Unauthorized }
 */
router.get("/meetings", teacherAuthMiddleware, getTeacherMeetings);

/**
 * @swagger
 * /teacher/meetings/{id}:
 *   get:
 *     tags: [Teacher]
 *     summary: Get a specific meeting by ID
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Meeting detail }
 *       404: { description: Meeting not found }
 *       401: { description: Unauthorized }
 */
router.get("/meetings/:id", teacherAuthMiddleware, getMeetingsById);

/**
 * @swagger
 * /teacher/meetings/create:
 *   post:
 *     tags: [Teacher]
 *     summary: Create a new meeting
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [studentId, subjectId, scheduledAt]
 *             properties:
 *               studentId: { type: string }
 *               subjectId: { type: string }
 *               scheduledAt: { type: string, format: date-time }
 *               duration: { type: integer, description: "Duration in minutes" }
 *     responses:
 *       201: { description: Meeting created }
 *       401: { description: Unauthorized }
 */
router.post("/meetings/create", teacherAuthMiddleware, createMeeting);

/**
 * @swagger
 * /teacher/meetings/start/{id}:
 *   get:
 *     tags: [Teacher]
 *     summary: Start a meeting (get join token/URL)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Meeting join details returned }
 *       404: { description: Meeting not found }
 *       401: { description: Unauthorized }
 */
router.get("/meetings/start/:id", teacherAuthMiddleware, startMeeting);

//################ Chat Routes #########################

/**
 * @swagger
 * /teacher/chats:
 *   get:
 *     tags: [Teacher]
 *     summary: Get all chats for the teacher
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of chats }
 *       401: { description: Unauthorized }
 */
router.get("/chats", teacherAuthMiddleware, getChats);

/**
 * @swagger
 * /teacher/chats/create/{receiverid}:
 *   post:
 *     tags: [Teacher]
 *     summary: Create a chat with a student
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: receiverid
 *         required: true
 *         schema: { type: string }
 *         description: Student user ID
 *     responses:
 *       201: { description: Chat created }
 *       401: { description: Unauthorized }
 */
router.post("/chats/create/:receiverid", teacherAuthMiddleware, createChat);

/**
 * @swagger
 * /teacher/chats/block/{chatId}:
 *   post:
 *     tags: [Teacher]
 *     summary: Block a chat
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Chat blocked }
 *       401: { description: Unauthorized }
 */
router.post("/chats/block/:chatId", teacherAuthMiddleware, blockChat);

/**
 * @swagger
 * /teacher/chats/unblock/{chatId}:
 *   post:
 *     tags: [Teacher]
 *     summary: Unblock a chat
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Chat unblocked }
 *       401: { description: Unauthorized }
 */
router.post("/chats/unblock/:chatId", teacherAuthMiddleware, unblockChat);

/**
 * @swagger
 * /teacher/chats/report/{chatId}:
 *   post:
 *     tags: [Teacher]
 *     summary: Report a chat
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason: { type: string }
 *     responses:
 *       200: { description: Chat reported }
 *       401: { description: Unauthorized }
 */
router.post("/chats/report/:chatId", teacherAuthMiddleware, reportChat);

/**
 * @swagger
 * /teacher/chats/media/upload:
 *   post:
 *     tags: [Teacher]
 *     summary: Upload media in a chat
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *               chatId: { type: string }
 *     responses:
 *       200: { description: Media uploaded, URL returned }
 *       401: { description: Unauthorized }
 */
router.post("/chats/media/upload", teacherAuthMiddleware, fileUpload("chats"), handleMediaUpload);

//################ Document Routes #########################

/**
 * @swagger
 * /teacher/documents:
 *   get:
 *     tags: [Teacher]
 *     summary: Get all student documents assigned to teacher
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of documents }
 *       401: { description: Unauthorized }
 */
router.get("/documents", teacherAuthMiddleware, getDocuments);

/**
 * @swagger
 * /teacher/documents/details/{id}:
 *   get:
 *     tags: [Teacher]
 *     summary: Get a single document detail
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Document detail }
 *       404: { description: Not found }
 *       401: { description: Unauthorized }
 */
router.get("/documents/details/:id", teacherAuthMiddleware, getSingleDocument);

/**
 * @swagger
 * /teacher/documents/comment/attachment:
 *   post:
 *     tags: [Teacher]
 *     summary: Upload attachment to a document comment
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *               documentId: { type: string }
 *     responses:
 *       200: { description: Attachment uploaded }
 *       401: { description: Unauthorized }
 */
router.post("/documents/comment/attachment", teacherAuthMiddleware, fileUpload("comments"), uploadAttachment);

/**
 * @swagger
 * /teacher/documents/details/{id}/mark-answered:
 *   post:
 *     tags: [Teacher]
 *     summary: Mark a student document as answered
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Document marked as answered }
 *       404: { description: Document not found }
 *       401: { description: Unauthorized }
 */
router.post("/documents/details/:id/mark-answered", teacherAuthMiddleware, markasAnswered);

export default router;
