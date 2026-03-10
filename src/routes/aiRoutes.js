import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { getUserData } from "../controllers/ai/tempControllers.js";
import {
  getTodoForStudent, getTodos,
} from "../controllers/ai/todoControllers.js";
import {
  createManualFlashCard, deleteFlashCardSet, evaluateExamSimulationSingle,
  evaluateSimulationExam, generateFlashcards, generateSimulationExam,
  getAnalytics, getCategoryAndTopics, getFlashCards, getLearningProfile,
  getPrognosis, mixFlashcards, searchOrCreateTopic, trackFlashcardDirection,
  trackFlashcardDirectionBatch, trackManualFlashcardDirection,
  trackManualFlashcardDirectionBatch, updateManualFlashCard,
} from "../controllers/student/aiControllers.js";

const router = Router();

/**
 * @swagger
 * /ai/get-user:
 *   get:
 *     tags: [AI]
 *     summary: Get AI-relevant user data for the authenticated student
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: User AI data returned }
 *       401: { description: Unauthorized }
 */
router.get("/get-user", authMiddleware, getUserData);

/**
 * @swagger
 * /ai/todos:
 *   get:
 *     tags: [AI]
 *     summary: Get all todos for AI processing
 *     responses:
 *       200: { description: List of todos }
 */
router.get("/todos", getTodos);

/**
 * @swagger
 * /ai/todos/{id}:
 *   get:
 *     tags: [AI]
 *     summary: Get todos for a specific student (AI access)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Student ID
 *     responses:
 *       200: { description: Student todos returned }
 *       404: { description: Student not found }
 */
router.get("/todos/:id", getTodoForStudent);

/**
 * @swagger
 * /ai/categories-and-topics/{subjectId}:
 *   get:
 *     tags: [AI]
 *     summary: Get categories and topics for a subject (used for flashcard/exam generation)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: subjectId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Categories and topics returned }
 *       401: { description: Unauthorized }
 */
router.get("/categories-and-topics/:subjectId", authMiddleware, getCategoryAndTopics);

/**
 * @swagger
 * /ai/search-or-create-topic:
 *   post:
 *     tags: [AI]
 *     summary: Search for an existing topic or create a new one
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, subjectId]
 *             properties:
 *               name: { type: string, example: "Quadratic Equations" }
 *               subjectId: { type: string }
 *               categoryId: { type: string }
 *     responses:
 *       200: { description: Topic found or created }
 *       401: { description: Unauthorized }
 */
router.post("/search-or-create-topic", authMiddleware, searchOrCreateTopic);

/**
 * @swagger
 * /ai/generate-flashcards:
 *   post:
 *     tags: [AI]
 *     summary: Generate AI flashcards for a topic
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [topicId, subjectId]
 *             properties:
 *               topicId: { type: string }
 *               subjectId: { type: string }
 *               count: { type: integer, default: 10, description: "Number of flashcards to generate" }
 *     responses:
 *       200:
 *         description: Flashcards generated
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
 *                         flashcardId: { type: string }
 *                         cards: { type: array, items: { type: object } }
 *       401: { description: Unauthorized }
 */
router.post("/generate-flashcards", authMiddleware, generateFlashcards);

/**
 * @swagger
 * /ai/flashcards:
 *   get:
 *     tags: [AI]
 *     summary: Get all flashcard sets for the student
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: List of flashcard sets }
 *       401: { description: Unauthorized }
 */
router.get("/flashcards", authMiddleware, getFlashCards);

/**
 * @swagger
 * /ai/flashcards/{flashcardId}/mix:
 *   get:
 *     tags: [AI]
 *     summary: Get a shuffled/mixed version of a flashcard set
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: flashcardId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Mixed flashcard set returned }
 *       404: { description: Flashcard set not found }
 *       401: { description: Unauthorized }
 */
router.get("/flashcards/:flashcardId/mix", authMiddleware, mixFlashcards);

/**
 * @swagger
 * /ai/learning-profile:
 *   get:
 *     tags: [AI]
 *     summary: Get the student's AI-generated learning profile
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: Learning profile returned }
 *       401: { description: Unauthorized }
 */
router.get("/learning-profile", authMiddleware, getLearningProfile);

/**
 * @swagger
 * /ai/flashcards/track-swipe:
 *   post:
 *     tags: [AI]
 *     summary: Track a single flashcard swipe direction (known/unknown)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [flashcardId, cardId, direction]
 *             properties:
 *               flashcardId: { type: string }
 *               cardId: { type: string }
 *               direction: { type: string, enum: [left, right], description: "left = unknown, right = known" }
 *     responses:
 *       200: { description: Swipe tracked }
 *       401: { description: Unauthorized }
 */
router.post("/flashcards/track-swipe", authMiddleware, trackFlashcardDirection);

/**
 * @swagger
 * /ai/flashcards/track-swipe-batch:
 *   post:
 *     tags: [AI]
 *     summary: Track multiple flashcard swipe directions in a batch
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [flashcardId, swipes]
 *             properties:
 *               flashcardId: { type: string }
 *               swipes:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     cardId: { type: string }
 *                     direction: { type: string, enum: [left, right] }
 *     responses:
 *       200: { description: Batch swipes tracked }
 *       401: { description: Unauthorized }
 */
router.post("/flashcards/track-swipe-batch", authMiddleware, trackFlashcardDirectionBatch);

/**
 * @swagger
 * /ai/flashcards/prognosis:
 *   get:
 *     tags: [AI]
 *     summary: Get AI-generated learning prognosis for the student
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: Prognosis data returned }
 *       401: { description: Unauthorized }
 */
router.get("/flashcards/prognosis", authMiddleware, getPrognosis);

/**
 * @swagger
 * /ai/flashcards/manual:
 *   get:
 *     tags: [AI]
 *     summary: Get all manually created flashcard sets
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: Manual flashcard sets returned }
 *       401: { description: Unauthorized }
 */
router.get("/flashcards/manual", authMiddleware, getFlashCards);

/**
 * @swagger
 * /ai/flashcards/manual/create:
 *   post:
 *     tags: [AI]
 *     summary: Create a manual flashcard set
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, cards]
 *             properties:
 *               title: { type: string }
 *               subjectId: { type: string }
 *               cards:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [front, back]
 *                   properties:
 *                     front: { type: string }
 *                     back: { type: string }
 *     responses:
 *       201: { description: Manual flashcard set created }
 *       401: { description: Unauthorized }
 */
router.post("/flashcards/manual/create", authMiddleware, createManualFlashCard);

/**
 * @swagger
 * /ai/flashcards/manual/update/{setId}:
 *   put:
 *     tags: [AI]
 *     summary: Update a manual flashcard set
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: setId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               cards:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     front: { type: string }
 *                     back: { type: string }
 *     responses:
 *       200: { description: Flashcard set updated }
 *       401: { description: Unauthorized }
 */
router.put("/flashcards/manual/update/:setId", authMiddleware, updateManualFlashCard);

/**
 * @swagger
 * /ai/flashcards/manual/track:
 *   post:
 *     tags: [AI]
 *     summary: Track a single manual flashcard swipe direction
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [setId, cardId, direction]
 *             properties:
 *               setId: { type: string }
 *               cardId: { type: string }
 *               direction: { type: string, enum: [left, right] }
 *     responses:
 *       200: { description: Swipe tracked }
 *       401: { description: Unauthorized }
 */
router.post("/flashcards/manual/track", authMiddleware, trackManualFlashcardDirection);

/**
 * @swagger
 * /ai/flashcards/manual/track-batch:
 *   post:
 *     tags: [AI]
 *     summary: Track multiple manual flashcard swipes in a batch
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [setId, swipes]
 *             properties:
 *               setId: { type: string }
 *               swipes:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     cardId: { type: string }
 *                     direction: { type: string, enum: [left, right] }
 *     responses:
 *       200: { description: Batch swipes tracked }
 *       401: { description: Unauthorized }
 */
router.post("/flashcards/manual/track-batch", authMiddleware, trackManualFlashcardDirectionBatch);

/**
 * @swagger
 * /ai/flashcards/delete/{flashcardId}:
 *   delete:
 *     tags: [AI]
 *     summary: Delete a flashcard set
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: flashcardId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Flashcard set deleted }
 *       404: { description: Not found }
 *       401: { description: Unauthorized }
 */
router.delete("/flashcards/delete/:flashcardId", authMiddleware, deleteFlashCardSet);

/**
 * @swagger
 * /ai/exam-simulation/generate:
 *   post:
 *     tags: [AI]
 *     summary: Generate an AI exam simulation
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [subjectId, topicId]
 *             properties:
 *               subjectId: { type: string }
 *               topicId: { type: string }
 *               questionCount: { type: integer, default: 10 }
 *               difficulty: { type: string, enum: [easy, medium, hard], default: "medium" }
 *     responses:
 *       200:
 *         description: Exam simulation generated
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
 *                         examId: { type: string }
 *                         questions: { type: array, items: { type: object } }
 *       401: { description: Unauthorized }
 */
router.post("/exam-simulation/generate", authMiddleware, generateSimulationExam);

/**
 * @swagger
 * /ai/exam-simulation/evaluate:
 *   post:
 *     tags: [AI]
 *     summary: Evaluate a completed exam simulation (all answers at once)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [examId, answers]
 *             properties:
 *               examId: { type: string }
 *               answers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     questionId: { type: string }
 *                     answer: { type: string }
 *     responses:
 *       200:
 *         description: Exam evaluated — score and feedback returned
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
 *                         score: { type: number }
 *                         totalQuestions: { type: integer }
 *                         results: { type: array, items: { type: object } }
 *       401: { description: Unauthorized }
 */
router.post("/exam-simulation/evaluate", authMiddleware, evaluateSimulationExam);

/**
 * @swagger
 * /ai/exam-simulation/evaluate/single:
 *   post:
 *     tags: [AI]
 *     summary: Evaluate a single exam simulation answer in real-time
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [examId, questionId, answer]
 *             properties:
 *               examId: { type: string }
 *               questionId: { type: string }
 *               answer: { type: string }
 *     responses:
 *       200:
 *         description: Single answer evaluated — correct/incorrect + explanation
 *       401: { description: Unauthorized }
 */
router.post("/exam-simulation/evaluate/single", authMiddleware, evaluateExamSimulationSingle);

/**
 * @swagger
 * /ai/user-analytics:
 *   get:
 *     tags: [AI]
 *     summary: Get AI learning analytics for the student
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Analytics data returned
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
 *                         flashcardsStudied: { type: integer }
 *                         examsCompleted: { type: integer }
 *                         averageScore: { type: number }
 *                         weeklyActivity: { type: array, items: { type: object } }
 *       401: { description: Unauthorized }
 */
router.get("/user-analytics", authMiddleware, getAnalytics);

export default router;
