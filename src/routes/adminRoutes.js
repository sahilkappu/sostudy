import { Router } from "express";
import {
  createGrade, getGrades, getGradeById, deleteGrade, updateGrade,
} from "../controllers/admin/gradeControllers.js";
import {
  createSchool, getAllSchools, getSchoolById, updateSchoolById, deleteSchoolById,
} from "../controllers/admin/schoolControllers.js";
import {
  createState, getAllStates, getStateById, updateStateById, deleteStateById,
} from "../controllers/admin/statesControllers.js";
import { validationMiddleware } from "../middlewares/validationMiddlewares.js";
import { fileUpload } from "../middlewares/fileHandler.js";
import {
  forgetPassword, loginAdmin, resetPassword,
} from "../controllers/admin/authControllers.js";
import { adminAuthMiddleware } from "../middlewares/adminAuthMiddleware.js";
import { fileParserMiddleware } from "../middlewares/parsingMiddleware.js";
import {
  approveStudent, approveTeacher, assignStudentToTeacher, getAssignedStudents,
  getAssignedTeachers, getSubjectsStudents, getTarrif, getTeacherMeetings,
  getTeachersForStudent, getTeacherTarrif, getUsers, updateFreeLessons,
  updateTariff, updateTeacherTariff, updateUser,
} from "../controllers/admin/usersControllers.js";
import {
  createSubject, deleteSubjectById, getAllSubjects, getSubjectById, updateSubjectById,
} from "../controllers/admin/subjectsControllers.js";
import { imageSchema, schoolSchema, subjectSchema } from "../utils/validationSchemas.js";
import {
  createBadWord, deleteBadwordById, getAllBadwords, getBadWordbyId, updateBadwordById,
} from "../controllers/admin/badWordsControllers.js";
import { deleteSuggestion, getAllSuggestions } from "../controllers/admin/suggestionsControllers.js";
import {
  createOrUpdateAvailability, getAvailability, getTeacherAvailability, updateTeacherAvailability,
} from "../controllers/admin/availabilityControllers.js";
import {
  addDataProtection, addPrivacyPolicy, deleteDataProtection, deleteLoginImage,
  deletePrivacyPolicy, getAllLoginSlider, getDataProtections, getPrivacyPolicies,
  updateDataProtection, updatePrivacyPolicy, uploadLoginImage,
} from "../controllers/admin/settingsControllers.js";
import {
  assignTeacher, getGroupById, getGroups, getTeachersForGroup,
} from "../controllers/admin/connect/groupControllers.js";
import { getSickNotes } from "../controllers/admin/connect/index.js";
import {
  addConnectedSubject, deleteConnectedSubject, getAllConnectedSubjects,
  getConnectedSubject, updateConnectedSubject,
} from "../controllers/admin/connect/subjectsControllers.js";
import {
  addMappedSchool, addMappedSchoolMapping, deleteMappedSchool, deleteMapping,
  getMappedSchools, getMappedSchoolsWithUnmappedGrades, updateMappedSchool,
} from "../controllers/admin/mappedSchoolControllers.js";

const router = Router();

/*************** Auth Routes ******************/

/**
 * @swagger
 * /admin/login:
 *   post:
 *     tags: [Admin - Auth]
 *     summary: Admin login
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful — returns admin JWT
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
 *       400: { description: Invalid credentials }
 */
router.post("/login", loginAdmin);

/**
 * @swagger
 * /admin/forget-password:
 *   post:
 *     tags: [Admin - Auth]
 *     summary: Send OTP to admin email for password reset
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
 *       200: { description: OTP sent }
 *       404: { description: Admin not found }
 */
router.post("/forget-password", forgetPassword);

/**
 * @swagger
 * /admin/reset-password:
 *   post:
 *     tags: [Admin - Auth]
 *     summary: Reset admin password using forgetPasswordToken
 *     security:
 *       - AdminBearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [password]
 *             properties:
 *               password: { type: string, format: password }
 *     responses:
 *       200: { description: Password reset successfully }
 *       401: { description: Unauthorized }
 */
router.post("/reset-password", adminAuthMiddleware, resetPassword);

/*************** Users Routes ******************/

/**
 * @swagger
 * /admin/users:
 *   get:
 *     tags: [Admin - Users]
 *     summary: Get all users (students and teachers)
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [student, teacher] }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [active, draft, deleted, deactivated] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: List of users
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/User' }
 *       401: { description: Unauthorized }
 */
router.get("/users", adminAuthMiddleware, getUsers);

/**
 * @swagger
 * /admin/teacher/approve/{id}:
 *   post:
 *     tags: [Admin - Users]
 *     summary: Approve or reject a teacher application
 *     security:
 *       - AdminBearerAuth: []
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
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [active, deleted], example: "active" }
 *     responses:
 *       200: { description: Teacher status updated }
 *       401: { description: Unauthorized }
 *       404: { description: Teacher not found }
 */
router.post("/teacher/approve/:id", adminAuthMiddleware, approveTeacher);

/**
 * @swagger
 * /admin/user/update/{id}:
 *   put:
 *     tags: [Admin - Users]
 *     summary: Update a user (supports file upload)
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               status: { type: string, enum: [active, deleted, deactivated] }
 *               profileImage: { type: string, format: binary }
 *     responses:
 *       200: { description: User updated }
 *       401: { description: Unauthorized }
 *       404: { description: User not found }
 */
router.put("/user/update/:id", adminAuthMiddleware, fileUpload(), updateUser);

/**
 * @swagger
 * /admin/student/approve/{id}:
 *   post:
 *     tags: [Admin - Users]
 *     summary: Approve or reject a student premium request
 *     security:
 *       - AdminBearerAuth: []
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
 *             required: [premium]
 *             properties:
 *               premium: { type: string, enum: [approved, rejected] }
 *     responses:
 *       200: { description: Student premium request updated }
 *       401: { description: Unauthorized }
 *       404: { description: Student not found }
 */
router.post("/student/approve/:id", adminAuthMiddleware, approveStudent);

/**
 * @swagger
 * /admin/student/tariff/update/{id}:
 *   put:
 *     tags: [Admin - Users]
 *     summary: Update tariff for a student
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               tariff: { type: string }
 *     responses:
 *       200: { description: Tariff updated }
 *       401: { description: Unauthorized }
 */
router.put("/student/tariff/update/:id", adminAuthMiddleware, updateTariff);

/**
 * @swagger
 * /admin/student/tariff/{id}:
 *   get:
 *     tags: [Admin - Users]
 *     summary: Get tariff for a student
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Student tariff returned }
 *       401: { description: Unauthorized }
 */
router.get("/student/tariff/:id", adminAuthMiddleware, getTarrif);

/**
 * @swagger
 * /admin/student/{id}/extra-lessons/update:
 *   put:
 *     tags: [Admin - Users]
 *     summary: Update free/extra lesson count for a student
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               extraLessons: { type: integer, example: 3 }
 *     responses:
 *       200: { description: Extra lessons updated }
 *       401: { description: Unauthorized }
 */
router.put("/student/:id/extra-lessons/update", adminAuthMiddleware, updateFreeLessons);

/**
 * @swagger
 * /admin/teacher/tariff/update/{id}:
 *   put:
 *     tags: [Admin - Users]
 *     summary: Update tariff for a teacher
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               tariff: { type: string }
 *     responses:
 *       200: { description: Teacher tariff updated }
 *       401: { description: Unauthorized }
 */
router.put("/teacher/tariff/update/:id", adminAuthMiddleware, updateTeacherTariff);

/**
 * @swagger
 * /admin/teacher/tariff/{id}:
 *   get:
 *     tags: [Admin - Users]
 *     summary: Get tariff for a teacher
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Teacher tariff returned }
 *       401: { description: Unauthorized }
 */
router.get("/teacher/tariff/:id", adminAuthMiddleware, getTeacherTarrif);

/*************** Grades Routes ******************/

/**
 * @swagger
 * /admin/grades:
 *   get:
 *     tags: [Admin - Content]
 *     summary: Get all grades
 *     security:
 *       - AdminBearerAuth: []
 *     responses:
 *       200: { description: List of grades }
 *       401: { description: Unauthorized }
 *   post:
 *     tags: [Admin - Content]
 *     summary: Create a new grade
 *     security:
 *       - AdminBearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: "Grade 10" }
 *     responses:
 *       201: { description: Grade created }
 *       401: { description: Unauthorized }
 */
router.route("/grades").get(adminAuthMiddleware, getGrades).post(adminAuthMiddleware, createGrade);

/**
 * @swagger
 * /admin/grades/{id}:
 *   get:
 *     tags: [Admin - Content]
 *     summary: Get a grade by ID
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Grade returned }
 *       404: { description: Grade not found }
 *   put:
 *     tags: [Admin - Content]
 *     summary: Update a grade
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *     responses:
 *       200: { description: Grade updated }
 *   delete:
 *     tags: [Admin - Content]
 *     summary: Delete a grade
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Grade deleted }
 */
router.route("/grades/:id").get(adminAuthMiddleware, getGradeById).put(adminAuthMiddleware, updateGrade).delete(adminAuthMiddleware, deleteGrade);

/*************** School Routes ******************/

/**
 * @swagger
 * /admin/school:
 *   post:
 *     tags: [Admin - Content]
 *     summary: Create a new school (with optional image upload)
 *     security:
 *       - AdminBearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: "Lincoln High School" }
 *               image: { type: string, format: binary }
 *     responses:
 *       201: { description: School created }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 *   get:
 *     tags: [Admin - Content]
 *     summary: Get all schools
 *     security:
 *       - AdminBearerAuth: []
 *     responses:
 *       200: { description: List of schools }
 *       401: { description: Unauthorized }
 */
router.route("/school")
  .post(adminAuthMiddleware, validationMiddleware(schoolSchema), fileUpload(), createSchool)
  .get(adminAuthMiddleware, getAllSchools);

/**
 * @swagger
 * /admin/school/{id}:
 *   get:
 *     tags: [Admin - Content]
 *     summary: Get a school by ID
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: School returned }
 *       404: { description: School not found }
 *   put:
 *     tags: [Admin - Content]
 *     summary: Update a school (supports image upload)
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               image: { type: string, format: binary }
 *     responses:
 *       200: { description: School updated }
 *   delete:
 *     tags: [Admin - Content]
 *     summary: Delete a school
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: School deleted }
 */
router.route("/school/:id")
  .get(adminAuthMiddleware, getSchoolById)
  .put(adminAuthMiddleware, fileUpload(), updateSchoolById)
  .delete(adminAuthMiddleware, deleteSchoolById);

/*************** States Routes ******************/

/**
 * @swagger
 * /admin/states:
 *   post:
 *     tags: [Admin - Content]
 *     summary: Create a new state
 *     security:
 *       - AdminBearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: "California" }
 *     responses:
 *       201: { description: State created }
 *       401: { description: Unauthorized }
 *   get:
 *     tags: [Admin - Content]
 *     summary: Get all states
 *     security:
 *       - AdminBearerAuth: []
 *     responses:
 *       200: { description: List of states }
 *       401: { description: Unauthorized }
 */
router.route("/states").post(adminAuthMiddleware, createState).get(adminAuthMiddleware, getAllStates);

/**
 * @swagger
 * /admin/states/{id}:
 *   get:
 *     tags: [Admin - Content]
 *     summary: Get a state by ID
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: State returned }
 *       404: { description: Not found }
 *   put:
 *     tags: [Admin - Content]
 *     summary: Update a state
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *     responses:
 *       200: { description: State updated }
 *   delete:
 *     tags: [Admin - Content]
 *     summary: Delete a state
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: State deleted }
 */
router.route("/states/:id")
  .get(adminAuthMiddleware, getStateById)
  .put(adminAuthMiddleware, updateStateById)
  .delete(adminAuthMiddleware, deleteStateById);

/*************** Bad Words Routes ******************/

/**
 * @swagger
 * /admin/badwords:
 *   post:
 *     tags: [Admin - Settings]
 *     summary: Add a bad word to the filter list
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [word]
 *             properties:
 *               word: { type: string, example: "badword" }
 *     responses:
 *       201: { description: Bad word added }
 *   get:
 *     tags: [Admin - Settings]
 *     summary: Get all bad words
 *     responses:
 *       200: { description: List of bad words }
 */
router.route("/badwords").post(createBadWord).get(getAllBadwords);

/**
 * @swagger
 * /admin/badwords/{id}:
 *   get:
 *     tags: [Admin - Settings]
 *     summary: Get a bad word by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Bad word returned }
 *       404: { description: Not found }
 *   put:
 *     tags: [Admin - Settings]
 *     summary: Update a bad word
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               word: { type: string }
 *     responses:
 *       200: { description: Bad word updated }
 *   delete:
 *     tags: [Admin - Settings]
 *     summary: Delete a bad word
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Bad word deleted }
 */
router.route("/badwords/:id").get(getBadWordbyId).put(updateBadwordById).delete(deleteBadwordById);

/*************** Subjects Routes ******************/

/**
 * @swagger
 * /admin/subject/connected:
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get all connected subjects
 *     responses:
 *       200: { description: List of connected subjects }
 *   post:
 *     tags: [Admin - Connect]
 *     summary: Add a connected subject
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               subject: { type: string }
 *               grade: { type: string }
 *     responses:
 *       201: { description: Connected subject added }
 */
router.route("/subject/connected/:id").get(getConnectedSubject);
router.route("/subject/connected").get(getAllConnectedSubjects);
router.route("/subject/connected").post(addConnectedSubject);

/**
 * @swagger
 * /admin/subject/connected/{id}/update:
 *   put:
 *     tags: [Admin - Connect]
 *     summary: Update a connected subject
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               subject: { type: string }
 *               grade: { type: string }
 *     responses:
 *       200: { description: Connected subject updated }
 */
router.route("/subject/connected/:id/update").put(updateConnectedSubject);

/**
 * @swagger
 * /admin/subject/connected/{id}/delete:
 *   delete:
 *     tags: [Admin - Connect]
 *     summary: Delete a connected subject
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Connected subject deleted }
 */
router.route("/subject/connected/:id/delete").delete(deleteConnectedSubject);

/**
 * @swagger
 * /admin/subject:
 *   post:
 *     tags: [Admin - Content]
 *     summary: Create a subject (with icon upload)
 *     security:
 *       - AdminBearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: "Mathematics" }
 *               icon: { type: string, format: binary }
 *     responses:
 *       201: { description: Subject created }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 *   get:
 *     tags: [Admin - Content]
 *     summary: Get all subjects
 *     security:
 *       - AdminBearerAuth: []
 *     responses:
 *       200: { description: List of subjects }
 *       401: { description: Unauthorized }
 */
router.route("/subject")
  .post(adminAuthMiddleware, validationMiddleware(subjectSchema), fileUpload("subjects"), createSubject)
  .get(adminAuthMiddleware, getAllSubjects);

/**
 * @swagger
 * /admin/subject/{id}:
 *   get:
 *     tags: [Admin - Content]
 *     summary: Get a subject by ID
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Subject returned }
 *       404: { description: Not found }
 *   put:
 *     tags: [Admin - Content]
 *     summary: Update a subject (supports icon upload)
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               icon: { type: string, format: binary }
 *     responses:
 *       200: { description: Subject updated }
 *   delete:
 *     tags: [Admin - Content]
 *     summary: Delete a subject
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Subject deleted }
 */
router.route("/subject/:id")
  .get(adminAuthMiddleware, getSubjectById)
  .put(adminAuthMiddleware, fileUpload("subjects"), updateSubjectById)
  .delete(adminAuthMiddleware, deleteSubjectById);

/*************** Suggestions Routes ******************/

/**
 * @swagger
 * /admin/suggestions:
 *   get:
 *     tags: [Admin - Users]
 *     summary: Get all student suggestions
 *     security:
 *       - AdminBearerAuth: []
 *     responses:
 *       200: { description: List of suggestions }
 *       401: { description: Unauthorized }
 */
router.route("/suggestions").get(adminAuthMiddleware, getAllSuggestions);

/**
 * @swagger
 * /admin/suggestions/{id}:
 *   delete:
 *     tags: [Admin - Users]
 *     summary: Delete a suggestion
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Suggestion deleted }
 *       401: { description: Unauthorized }
 */
router.route("/suggestions/:id").delete(adminAuthMiddleware, deleteSuggestion);

/*************** Availability Routes ******************/

/**
 * @swagger
 * /admin/student/availability/{id}:
 *   put:
 *     tags: [Admin - Connect]
 *     summary: Create or update student availability schedule
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               availability:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     day: { type: string, example: "Monday" }
 *                     slots: { type: array, items: { type: string } }
 *     responses:
 *       200: { description: Availability saved }
 *       401: { description: Unauthorized }
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get student availability schedule
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Availability returned }
 *       401: { description: Unauthorized }
 */
router.route("/student/availability/:id").put(adminAuthMiddleware, createOrUpdateAvailability);
router.get("/student/availability/:id", adminAuthMiddleware, getAvailability);

/**
 * @swagger
 * /admin/student/assigned-teachers/{id}:
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get all teachers assigned to a student
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of assigned teachers }
 *       401: { description: Unauthorized }
 */
router.get("/student/assigned-teachers/:id", adminAuthMiddleware, getAssignedTeachers);

/**
 * @swagger
 * /admin/teacher/availability/{id}:
 *   put:
 *     tags: [Admin - Connect]
 *     summary: Update teacher availability schedule
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               availability:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     day: { type: string }
 *                     slots: { type: array, items: { type: string } }
 *     responses:
 *       200: { description: Teacher availability updated }
 *       401: { description: Unauthorized }
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get teacher availability schedule
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Teacher availability returned }
 *       401: { description: Unauthorized }
 */
router.route("/teacher/availability/:id").put(adminAuthMiddleware, updateTeacherAvailability);
router.get("/teacher/availability/:id", adminAuthMiddleware, getTeacherAvailability);

/**
 * @swagger
 * /admin/teacher/assigned-students/{id}:
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get all students assigned to a teacher
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of assigned students }
 *       401: { description: Unauthorized }
 */
router.get("/teacher/assigned-students/:id", adminAuthMiddleware, getAssignedStudents);

/**
 * @swagger
 * /admin/teacher/{id}/meetings:
 *   get:
 *     tags: [Admin - Users]
 *     summary: Get all meetings for a teacher
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of teacher meetings }
 *       401: { description: Unauthorized }
 */
router.get("/teacher/:id/meetings", adminAuthMiddleware, getTeacherMeetings);

/*************** Login Slider Routes ******************/

/**
 * @swagger
 * /admin/login-slider:
 *   post:
 *     tags: [Admin - Settings]
 *     summary: Upload a new login slider image
 *     security:
 *       - AdminBearerAuth: []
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
 *       201: { description: Slider image uploaded }
 *       401: { description: Unauthorized }
 *   get:
 *     tags: [Admin - Settings]
 *     summary: Get all login slider images
 *     security:
 *       - AdminBearerAuth: []
 *     responses:
 *       200: { description: List of slider images }
 *       401: { description: Unauthorized }
 */
router.route("/login-slider")
  .post(adminAuthMiddleware, validationMiddleware(imageSchema), fileUpload("settings"), uploadLoginImage)
  .get(adminAuthMiddleware, getAllLoginSlider);

/**
 * @swagger
 * /admin/login-slider/{id}:
 *   delete:
 *     tags: [Admin - Settings]
 *     summary: Delete a login slider image
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Slider image deleted }
 *       401: { description: Unauthorized }
 */
router.route("/login-slider/:id").delete(adminAuthMiddleware, deleteLoginImage);

/*************** Group And Connect Routes ******************/

/**
 * @swagger
 * /admin/connect/sicknotes:
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get all sick notes submitted by teachers
 *     security:
 *       - AdminBearerAuth: []
 *     responses:
 *       200: { description: List of sick notes }
 *       401: { description: Unauthorized }
 */
router.get("/connect/sicknotes", adminAuthMiddleware, getSickNotes);

/**
 * @swagger
 * /admin/group:
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get all groups
 *     security:
 *       - AdminBearerAuth: []
 *     responses:
 *       200: { description: List of groups }
 *       401: { description: Unauthorized }
 */
router.route("/group").get(adminAuthMiddleware, getGroups);

/**
 * @swagger
 * /admin/group/{id}:
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get a group by ID
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Group returned }
 *       401: { description: Unauthorized }
 */
router.route("/group/:id").get(adminAuthMiddleware, getGroupById);

/**
 * @swagger
 * /admin/group/{id}/assign-teacher:
 *   put:
 *     tags: [Admin - Connect]
 *     summary: Assign a teacher to a group
 *     security:
 *       - AdminBearerAuth: []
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
 *             required: [teacherId]
 *             properties:
 *               teacherId: { type: string }
 *     responses:
 *       200: { description: Teacher assigned }
 *       401: { description: Unauthorized }
 */
router.route("/group/:id/assign-teacher").put(adminAuthMiddleware, assignTeacher);

/**
 * @swagger
 * /admin/group/{id}/teachers:
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get teachers in a group
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of teachers in group }
 *       401: { description: Unauthorized }
 */
router.route("/group/:id/teachers").get(adminAuthMiddleware, getTeachersForGroup);

/**
 * @swagger
 * /admin/connect/students:
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get students grouped by subjects for teacher assignment
 *     security:
 *       - AdminBearerAuth: []
 *     responses:
 *       200: { description: Students with subject info }
 *       401: { description: Unauthorized }
 */
router.route("/connect/students").get(adminAuthMiddleware, getSubjectsStudents);

/**
 * @swagger
 * /admin/connect/students/{id}/get-teachers:
 *   get:
 *     tags: [Admin - Connect]
 *     summary: Get available teachers for a student
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Available teachers returned }
 *       401: { description: Unauthorized }
 */
router.route("/connect/students/:id/get-teachers").get(adminAuthMiddleware, getTeachersForStudent);

/**
 * @swagger
 * /admin/connect/students/assign-teacher:
 *   post:
 *     tags: [Admin - Connect]
 *     summary: Assign a teacher to a student
 *     security:
 *       - AdminBearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [studentId, teacherId, subjectId]
 *             properties:
 *               studentId: { type: string }
 *               teacherId: { type: string }
 *               subjectId: { type: string }
 *     responses:
 *       200: { description: Teacher assigned to student }
 *       401: { description: Unauthorized }
 */
router.route("/connect/students/assign-teacher").post(adminAuthMiddleware, assignStudentToTeacher);

/*************** Mapped School Routes ******************/

/**
 * @swagger
 * /admin/mapped/schools/{id}:
 *   get:
 *     tags: [Admin - Content]
 *     summary: Get mapped schools for a state
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: State ID
 *     responses:
 *       200: { description: List of mapped schools }
 *       401: { description: Unauthorized }
 */
router.route("/mapped/schools/:id").get(adminAuthMiddleware, getMappedSchools);

/**
 * @swagger
 * /admin/mapped/schools/{id}/delete:
 *   delete:
 *     tags: [Admin - Content]
 *     summary: Delete a mapped school
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Mapped school deleted }
 *       401: { description: Unauthorized }
 */
router.route("/mapped/schools/:id/delete").delete(adminAuthMiddleware, deleteMappedSchool);

/**
 * @swagger
 * /admin/mapped/schools/add:
 *   post:
 *     tags: [Admin - Content]
 *     summary: Add a mapped school (with file upload)
 *     security:
 *       - AdminBearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               image: { type: string, format: binary }
 *     responses:
 *       201: { description: Mapped school added }
 *       401: { description: Unauthorized }
 */
router.post("/mapped/schools/add", adminAuthMiddleware, fileUpload("mappedSchools"), addMappedSchool);

/**
 * @swagger
 * /admin/mapped/schools/add-mapping/{id}:
 *   post:
 *     tags: [Admin - Content]
 *     summary: Add a grade mapping to a mapped school
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               gradeId: { type: string }
 *     responses:
 *       200: { description: Mapping added }
 *       401: { description: Unauthorized }
 */
router.post("/mapped/schools/add-mapping/:id", adminAuthMiddleware, addMappedSchoolMapping);

/**
 * @swagger
 * /admin/mapped/schools/{id}/update:
 *   put:
 *     tags: [Admin - Content]
 *     summary: Update a mapped school
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               image: { type: string, format: binary }
 *     responses:
 *       200: { description: Mapped school updated }
 *       401: { description: Unauthorized }
 */
router.put("/mapped/schools/:id/update", adminAuthMiddleware, fileUpload("mappedSchools"), updateMappedSchool);

/**
 * @swagger
 * /admin/mapped/schools/{id}/delete-mapping/{mappingid}:
 *   delete:
 *     tags: [Admin - Content]
 *     summary: Delete a grade mapping from a mapped school
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: mappingid
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Mapping deleted }
 */
router.delete("/mapped/schools/:id/delete-mapping/:mappingid", deleteMapping);

/**
 * @swagger
 * /admin/mapped/schools/unmapped/{id}:
 *   get:
 *     tags: [Admin - Content]
 *     summary: Get mapped schools with unmapped grades for a state
 *     security:
 *       - AdminBearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: State ID
 *     responses:
 *       200: { description: Schools with unmapped grades }
 *       401: { description: Unauthorized }
 */
router.route("/mapped/schools/unmapped/:id").get(adminAuthMiddleware, getMappedSchoolsWithUnmappedGrades);

/*************** Privacy Policy Routes ******************/

/**
 * @swagger
 * /admin/privacy-policy:
 *   get:
 *     tags: [Admin - Settings]
 *     summary: Get all privacy policy entries
 *     responses:
 *       200: { description: Privacy policy content }
 */
router.get("/privacy-policy", getPrivacyPolicies);

/**
 * @swagger
 * /admin/privacy-policy/add:
 *   post:
 *     tags: [Admin - Settings]
 *     summary: Add a privacy policy entry
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               content: { type: string }
 *     responses:
 *       201: { description: Privacy policy added }
 */
router.post("/privacy-policy/add", addPrivacyPolicy);

/**
 * @swagger
 * /admin/privacy-policy/{id}/update:
 *   put:
 *     tags: [Admin - Settings]
 *     summary: Update a privacy policy entry
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               content: { type: string }
 *     responses:
 *       200: { description: Privacy policy updated }
 */
router.put("/privacy-policy/:id/update", updatePrivacyPolicy);

/**
 * @swagger
 * /admin/privacy-policy/{id}/delete:
 *   delete:
 *     tags: [Admin - Settings]
 *     summary: Delete a privacy policy entry
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Privacy policy deleted }
 */
router.delete("/privacy-policy/:id/delete", deletePrivacyPolicy);

/*************** Data Protection Routes ******************/

/**
 * @swagger
 * /admin/data-protection:
 *   get:
 *     tags: [Admin - Settings]
 *     summary: Get all data protection entries
 *     responses:
 *       200: { description: Data protection content }
 */
router.get("/data-protection", getDataProtections);

/**
 * @swagger
 * /admin/data-protection/add:
 *   post:
 *     tags: [Admin - Settings]
 *     summary: Add a data protection entry
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               content: { type: string }
 *     responses:
 *       201: { description: Data protection entry added }
 */
router.post("/data-protection/add", addDataProtection);

/**
 * @swagger
 * /admin/data-protection/{id}/update:
 *   put:
 *     tags: [Admin - Settings]
 *     summary: Update a data protection entry
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               content: { type: string }
 *     responses:
 *       200: { description: Data protection entry updated }
 */
router.put("/data-protection/:id/update", updateDataProtection);

/**
 * @swagger
 * /admin/data-protection/{id}/delete:
 *   delete:
 *     tags: [Admin - Settings]
 *     summary: Delete a data protection entry
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Data protection entry deleted }
 */
router.delete("/data-protection/:id/delete", deleteDataProtection);

export default router;
