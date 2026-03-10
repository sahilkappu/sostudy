import { Router } from "express";
import {
  editProfile, getClasswork, getClassworkByDate, getClassworkDetail,
  getClassworkForSubject, getStudent, getStudentSubjects, getSubjects,
  giveSuggestion, updateProfileImage, updateSchool, updateStudentSubjects,
  uploadClassWork, uploadClassWorkScanned,
} from "../controllers/student/profileControllers.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { validationMiddleware } from "../middlewares/validationMiddlewares.js";
import {
  classWorkSchema, classWorkSchemaScanned, documentsSchema, imageSchema,
} from "../utils/validationSchemas.js";
import { fileUpload } from "../middlewares/fileHandler.js";
import {
  generateFlashCard, getCompletedExams, getFlashCards, getKnowledgeLevel,
  getSkillMap, getTutorDetails, getTutors,
} from "../controllers/student/homeControllers.js";
import {
  getMeetings, getMeetingsTest, getSingleTeacherMeetings, joinMeeting, rateMeeting,
} from "../controllers/student/meetingControllers.js";
import {
  blockChat, createChat, getChats, handleMediaUpload, reportChat, unblockChat,
} from "../controllers/student/chatControllers.js";
import {
  deleteDocument, getDocuments, getSingleDocument, markasCompleted,
  markasPending, uploadAttachment, uploadDocument,
} from "../controllers/student/documentControllers.js";
import {
  getExtraLessons, requestFreeLesson,
} from "../controllers/student/extraLessonControllers.js";
import {
  addTodo, deleteTodo, getCategoryAndTopics, getTodo, getTodos, getTodoStats,
  markTodoasCompleted, updateDueDate, updateGradeNote,
} from "../controllers/student/todoControllers.js";
import {
  getSchoolWork, uploadSchoolWork,
} from "../controllers/student/schoolworkControllers.js";
import { checkPremiumStudent } from "../middlewares/premiumMiddleware.js";

const router = Router();

//################ Profile Routes #########################

/**
 * @swagger
 * /student/profile:
 *   get:
 *     tags: [Student]
 *     summary: Get authenticated student's profile
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Student profile data
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/StudentProfile' }
 *       401: { description: Unauthorized }
 */
router.get("/profile", getStudent);

/**
 * @swagger
 * /student/update-profile:
 *   put:
 *     tags: [Student]
 *     summary: Update student profile fields
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               studentFirstName: { type: string }
 *               studentLastName: { type: string }
 *               parentFirstName: { type: string }
 *               parentLastName: { type: string }
 *               phone: { type: string }
 *               countryCode: { type: string }
 *     responses:
 *       200: { description: Profile updated }
 *       401: { description: Unauthorized }
 */
router.put("/update-profile", editProfile);

/**
 * @swagger
 * /student/update-profile-image:
 *   put:
 *     tags: [Student]
 *     summary: Upload and update student profile image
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
router.put("/update-profile-image", validationMiddleware(imageSchema), fileUpload("profiles"), updateProfileImage);

/**
 * @swagger
 * /student/update-school:
 *   put:
 *     tags: [Student]
 *     summary: Update student's school
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [school]
 *             properties:
 *               school: { type: string, description: "School ID" }
 *     responses:
 *       200: { description: School updated }
 *       401: { description: Unauthorized }
 */
router.put("/update-school", updateSchool);

/**
 * @swagger
 * /student/subjects:
 *   get:
 *     tags: [Student]
 *     summary: Get all available subjects
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of subjects }
 *       401: { description: Unauthorized }
 */
router.get("/subjects", getSubjects);

/**
 * @swagger
 * /student/get-subjects:
 *   get:
 *     tags: [Student]
 *     summary: Get subjects enrolled by the student
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: Student's enrolled subjects }
 *       401: { description: Unauthorized }
 */
router.get("/get-subjects", getStudentSubjects);

/**
 * @swagger
 * /student/update-subjects:
 *   put:
 *     tags: [Student]
 *     summary: Update student's enrolled subjects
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
 *     responses:
 *       200: { description: Subjects updated }
 *       401: { description: Unauthorized }
 */
router.put("/update-subjects", updateStudentSubjects);

/**
 * @swagger
 * /student/suggestion:
 *   post:
 *     tags: [Student]
 *     summary: Submit a suggestion or feedback
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [message]
 *             properties:
 *               message: { type: string }
 *     responses:
 *       200: { description: Suggestion submitted }
 *       401: { description: Unauthorized }
 */
router.post("/suggestion", giveSuggestion);

//################ Classwork Routes #########################

/**
 * @swagger
 * /student/upload-classwork-manually:
 *   post:
 *     tags: [Student]
 *     summary: Upload classwork manually (file upload)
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
 *               subjectId: { type: string }
 *               title: { type: string }
 *     responses:
 *       201: { description: Classwork uploaded }
 *       401: { description: Unauthorized }
 */
router.post("/upload-classwork-manually", fileUpload("classwork"), uploadClassWork);

/**
 * @swagger
 * /student/upload-classwork-scanned:
 *   post:
 *     tags: [Student]
 *     summary: Upload classwork as scanned image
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
 *               subjectId: { type: string }
 *     responses:
 *       201: { description: Scanned classwork uploaded }
 *       401: { description: Unauthorized }
 */
router.post("/upload-classwork-scanned", fileUpload("classwork"), uploadClassWorkScanned);

/**
 * @swagger
 * /student/classwork:
 *   get:
 *     tags: [Student]
 *     summary: Get all classwork for the student
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of classwork }
 *       401: { description: Unauthorized }
 */
router.route("/classwork").get(getClasswork);

/**
 * @swagger
 * /student/classwork/{id}:
 *   get:
 *     tags: [Student]
 *     summary: Get classwork detail by ID
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Classwork detail }
 *       404: { description: Not found }
 *       401: { description: Unauthorized }
 */
router.route("/classwork/:id").get(getClassworkDetail);

/**
 * @swagger
 * /student/classwork/subject/{id}:
 *   get:
 *     tags: [Student]
 *     summary: Get classwork for a specific subject
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Subject ID
 *     responses:
 *       200: { description: Classwork list for subject }
 *       401: { description: Unauthorized }
 */
router.route("/classwork/subject/:id").get(getClassworkForSubject);

/**
 * @swagger
 * /student/classwork/date:
 *   post:
 *     tags: [Student]
 *     summary: Get classwork filtered by date
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [date]
 *             properties:
 *               date: { type: string, format: date, example: "2024-11-15" }
 *     responses:
 *       200: { description: Classwork for given date }
 *       401: { description: Unauthorized }
 */
router.route("/classwork/date").post(getClassworkByDate);

//################ Schoolwork Routes #########################

/**
 * @swagger
 * /student/upload-schoolwork:
 *   post:
 *     tags: [Student]
 *     summary: Upload school work file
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
 *               subjectId: { type: string }
 *     responses:
 *       201: { description: School work uploaded }
 *       401: { description: Unauthorized }
 */
router.post("/upload-schoolwork", fileUpload("schoolwork"), uploadSchoolWork);

/**
 * @swagger
 * /student/schoolwork:
 *   get:
 *     tags: [Student]
 *     summary: Get all school work for the student
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of school work }
 *       401: { description: Unauthorized }
 */
router.route("/schoolwork").get(getSchoolWork);

//################ Home / Tutors #########################

/**
 * @swagger
 * /student/tutors:
 *   get:
 *     tags: [Student]
 *     summary: Get list of available tutors for the student
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of tutors }
 *       401: { description: Unauthorized }
 */
router.route("/tutors").get(getTutors);

/**
 * @swagger
 * /student/tutors/{tid}:
 *   get:
 *     tags: [Student]
 *     summary: Get details of a specific tutor
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: tid
 *         required: true
 *         schema: { type: string }
 *         description: Tutor (teacher) ID
 *     responses:
 *       200: { description: Tutor details }
 *       404: { description: Tutor not found }
 *       401: { description: Unauthorized }
 */
router.route("/tutors/:tid").get(getTutorDetails);

//################ Meeting Routes #########################

/**
 * @swagger
 * /student/meetings:
 *   get:
 *     tags: [Student]
 *     summary: Get all meetings for the student (premium only)
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of meetings }
 *       401: { description: Unauthorized }
 *       403: { description: Premium access required }
 */
router.get("/meetings", checkPremiumStudent, getMeetings);

/**
 * @swagger
 * /student/meetings/test:
 *   get:
 *     tags: [Student]
 *     summary: Test meeting endpoint (premium only)
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: Test meeting data }
 *       403: { description: Premium access required }
 */
router.get("/meetings/test", checkPremiumStudent, getMeetingsTest);

/**
 * @swagger
 * /student/meetings/join/{id}:
 *   get:
 *     tags: [Student]
 *     summary: Join a meeting by ID (premium only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Meeting ID
 *     responses:
 *       200: { description: Meeting join token/URL returned }
 *       403: { description: Premium access required }
 *       404: { description: Meeting not found }
 */
router.get("/meetings/join/:id", checkPremiumStudent, joinMeeting);

/**
 * @swagger
 * /student/meetings/rate/{id}:
 *   post:
 *     tags: [Student]
 *     summary: Rate a completed meeting (premium only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [rating]
 *             properties:
 *               rating: { type: integer, minimum: 1, maximum: 5 }
 *               feedback: { type: string }
 *     responses:
 *       200: { description: Meeting rated }
 *       403: { description: Premium access required }
 */
router.post("/meetings/rate/:id", checkPremiumStudent, rateMeeting);

/**
 * @swagger
 * /student/teacher/meetings/{id}:
 *   get:
 *     tags: [Student]
 *     summary: Get meetings for a specific assigned teacher
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Teacher ID
 *     responses:
 *       200: { description: Meetings for the teacher }
 *       401: { description: Unauthorized }
 */
router.get("/teacher/meetings/:id", getSingleTeacherMeetings);

//################ Chat Routes #########################

/**
 * @swagger
 * /student/chats:
 *   get:
 *     tags: [Student]
 *     summary: Get all chats for the student (premium only)
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of chats }
 *       403: { description: Premium access required }
 */
router.get("/chats", checkPremiumStudent, getChats);

/**
 * @swagger
 * /student/chats/create/{receiverid}:
 *   post:
 *     tags: [Student]
 *     summary: Create a new chat with a teacher (premium only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: receiverid
 *         required: true
 *         schema: { type: string }
 *         description: Teacher user ID
 *     responses:
 *       201: { description: Chat created }
 *       403: { description: Premium access required }
 */
router.post("/chats/create/:receiverid", checkPremiumStudent, createChat);

/**
 * @swagger
 * /student/chats/block/{chatId}:
 *   post:
 *     tags: [Student]
 *     summary: Block a chat (premium only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Chat blocked }
 *       403: { description: Premium access required }
 */
router.post("/chats/block/:chatId", checkPremiumStudent, blockChat);

/**
 * @swagger
 * /student/chats/unblock/{chatId}:
 *   post:
 *     tags: [Student]
 *     summary: Unblock a chat (premium only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Chat unblocked }
 *       403: { description: Premium access required }
 */
router.post("/chats/unblock/:chatId", checkPremiumStudent, unblockChat);

/**
 * @swagger
 * /student/chats/report/{chatId}:
 *   post:
 *     tags: [Student]
 *     summary: Report a chat (premium only)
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
 *       403: { description: Premium access required }
 */
router.post("/chats/report/:chatId", checkPremiumStudent, reportChat);

/**
 * @swagger
 * /student/chats/media/upload:
 *   post:
 *     tags: [Student]
 *     summary: Upload media in a chat (premium only)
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
 *       403: { description: Premium access required }
 */
router.post("/chats/media/upload", checkPremiumStudent, fileUpload("chats"), handleMediaUpload);

//################ Document Routes #########################

/**
 * @swagger
 * /student/documents/upload:
 *   post:
 *     tags: [Student]
 *     summary: Upload a document (premium only, max 2 files)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               files: { type: array, items: { type: string, format: binary } }
 *               title: { type: string }
 *               subjectId: { type: string }
 *     responses:
 *       201: { description: Document uploaded }
 *       403: { description: Premium access required }
 */
router.post("/documents/upload", checkPremiumStudent, validationMiddleware(documentsSchema), fileUpload("documents", 2), uploadDocument);

/**
 * @swagger
 * /student/documents:
 *   get:
 *     tags: [Student]
 *     summary: Get all documents for the student (premium only)
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of documents }
 *       403: { description: Premium access required }
 */
router.get("/documents", checkPremiumStudent, getDocuments);

/**
 * @swagger
 * /student/documents/details/{id}:
 *   get:
 *     tags: [Student]
 *     summary: Get a single document detail (premium only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Document detail }
 *       404: { description: Document not found }
 *       403: { description: Premium access required }
 */
router.get("/documents/details/:id", checkPremiumStudent, getSingleDocument);

/**
 * @swagger
 * /student/documents/delete/{id}:
 *   delete:
 *     tags: [Student]
 *     summary: Delete a document (premium only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Document deleted }
 *       403: { description: Premium access required }
 */
router.delete("/documents/delete/:id", checkPremiumStudent, deleteDocument);

/**
 * @swagger
 * /student/documents/details/{id}/mark-pending:
 *   post:
 *     tags: [Student]
 *     summary: Mark a document as pending (premium only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Document marked as pending }
 *       403: { description: Premium access required }
 */
router.post("/documents/details/:id/mark-pending", checkPremiumStudent, markasPending);

/**
 * @swagger
 * /student/documents/details/{id}/mark-complete:
 *   post:
 *     tags: [Student]
 *     summary: Mark a document as complete (premium only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Document marked as complete }
 *       403: { description: Premium access required }
 */
router.post("/documents/details/:id/mark-complete", checkPremiumStudent, markasCompleted);

/**
 * @swagger
 * /student/documents/comment/attachment:
 *   post:
 *     tags: [Student]
 *     summary: Upload attachment to a document comment (premium only, max 2 files)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               files: { type: array, items: { type: string, format: binary } }
 *               documentId: { type: string }
 *     responses:
 *       200: { description: Attachment uploaded }
 *       403: { description: Premium access required }
 */
router.post("/documents/comment/attachment", checkPremiumStudent, fileUpload("comments", 2), uploadAttachment);

//################ Extra Lessons Routes #########################

/**
 * @swagger
 * /student/extra-lessons:
 *   get:
 *     tags: [Student]
 *     summary: Get all extra/free lessons for the student (premium only)
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of extra lessons }
 *       403: { description: Premium access required }
 */
router.get("/extra-lessons", checkPremiumStudent, getExtraLessons);

/**
 * @swagger
 * /student/extra-lessons/{id}:
 *   get:
 *     tags: [Student]
 *     summary: Get a specific extra lesson (premium only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Extra lesson detail }
 *       403: { description: Premium access required }
 */
router.get("/extra-lessons/:id", checkPremiumStudent, getExtraLessons);

/**
 * @swagger
 * /student/extra-lessons/request:
 *   post:
 *     tags: [Student]
 *     summary: Request a free extra lesson (premium only)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               teacherId: { type: string }
 *               subjectId: { type: string }
 *               message: { type: string }
 *     responses:
 *       200: { description: Extra lesson requested }
 *       403: { description: Premium access required }
 */
router.post("/extra-lessons/request", checkPremiumStudent, requestFreeLesson);

//################ Todo Routes #########################

/**
 * @swagger
 * /student/todos:
 *   get:
 *     tags: [Student]
 *     summary: Get all todos for the student
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of todos }
 *       401: { description: Unauthorized }
 */
router.get("/todos", getTodos);

/**
 * @swagger
 * /student/todos/add:
 *   post:
 *     tags: [Student]
 *     summary: Add a new todo
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, subjectId]
 *             properties:
 *               title: { type: string }
 *               subjectId: { type: string }
 *               dueDate: { type: string, format: date }
 *               categoryId: { type: string }
 *               topicId: { type: string }
 *     responses:
 *       201: { description: Todo created }
 *       401: { description: Unauthorized }
 */
router.post("/todos/add", addTodo);

/**
 * @swagger
 * /student/todos/get-stats:
 *   get:
 *     tags: [Student]
 *     summary: Get todo statistics (completed, pending counts)
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: Todo statistics }
 *       401: { description: Unauthorized }
 */
router.get("/todos/get-stats", getTodoStats);

/**
 * @swagger
 * /student/todos/{id}:
 *   get:
 *     tags: [Student]
 *     summary: Get a single todo by ID
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Todo detail }
 *       404: { description: Not found }
 */
router.get("/todos/:id", getTodo);

/**
 * @swagger
 * /student/todos/{id}/update-due-date:
 *   put:
 *     tags: [Student]
 *     summary: Update due date for a todo
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [dueDate]
 *             properties:
 *               dueDate: { type: string, format: date }
 *     responses:
 *       200: { description: Due date updated }
 */
router.put("/todos/:id/update-due-date", updateDueDate);

/**
 * @swagger
 * /student/todos/delete:
 *   delete:
 *     tags: [Student]
 *     summary: Delete one or more todos
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [ids]
 *             properties:
 *               ids:
 *                 type: array
 *                 items: { type: string }
 *     responses:
 *       200: { description: Todos deleted }
 */
router.delete("/todos/delete", deleteTodo);

/**
 * @swagger
 * /student/todos/{id}/mark-complete:
 *   get:
 *     tags: [Student]
 *     summary: Mark a todo as completed
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Todo marked as completed }
 */
router.get("/todos/:id/mark-complete", markTodoasCompleted);

/**
 * @swagger
 * /student/todos/{id}/add-grade:
 *   put:
 *     tags: [Student]
 *     summary: Add grade/note to a todo
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               grade: { type: string }
 *               note: { type: string }
 *     responses:
 *       200: { description: Grade/note added to todo }
 */
router.put("/todos/:id/add-grade", updateGradeNote);

/**
 * @swagger
 * /student/todos/{subjectId}/categories:
 *   get:
 *     tags: [Student]
 *     summary: Get todo categories and topics for a subject
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: subjectId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Categories and topics returned }
 */
router.get("/todos/:subjectId/categories", getCategoryAndTopics);

export default router;
