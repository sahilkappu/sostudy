import { isValidObjectId, validateSchema } from "../../helpers/validators.js";
import FlashCard from "../../models/flashCardModel.js";
import Student from "../../models/studentModel.js";
import Subject from "../../models/subjectModel.js";
import { aiApis } from "../../services/aiApiService.js";
import ApiResponse from "../../utils/ApiResponse.js";
import {
  generateExamSchema,
  generateFlashCardSchema,
  manualFlashCardSchema,
  trackFlashcardDirectionBatchSchema,
  trackFlashcardDirectionSchema,
  trackManualFlashcardDirectionBatchSchema,
  trackManualFlashcardDirectionSchema,
} from "../../utils/validationSchemas.js";
import crypto from "crypto";

export const getCategoryAndTopics = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { subjectId } = req.params;
    if (!subjectId) {
      return response.badRequest("Subject ID is required");
    }

    if (!isValidObjectId(subjectId)) {
      return response.badRequest("Invalid Subject ID");
    }

    const student = await Student.findOne(
      { userID: id },
      { state: 1, school: 1, grade: 1 },
    )
      .populate("school", "name")
      .populate("state", "name")
      .populate("grade", "name");

    const subject = await Subject.findOne({
      _id: subjectId,
    });

    const resp = await aiApis._getTopics(
      student?.state?.name?.toLowerCase(),
      student?.school?.name?.toLowerCase(),
      student?.grade?.name?.toLowerCase(),
      subject?.name?.toLowerCase(),
    );
    // const resp = await aiApis._getTopics(
    //   "bayern",
    //   "gymnasium",
    //   10,
    //   subject.name?.toLowerCase()
    // );

    if (!resp) {
      return response.success([], "Categories and topics fetched successfully");
    }
    const data = resp?.competencyAreas;

    const categoriesData = Object.entries(data).map(([category, topics]) => {
      const formattedTopics = Object.entries(topics).map(
        ([topicName, subTopics]) => ({
          name: topicName,
          subTopics: subTopics,
        }),
      );

      return {
        category: category,
        topics: formattedTopics,
      };
    });

    response.success(
      categoriesData,
      "Categories and topics fetched successfully",
    );
  } catch (error) {
    if (error?.status === 404) {
      return response.success([], "Categories and topics fetched successfully");
    }
    response.error(error.message);
  }
};

export const searchOrCreateTopic = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { searchInput, subjectId } = req.body;
    if (!searchInput) {
      return response.badRequest("Search input is required");
    }

    if (!subjectId) {
      return response.badRequest("Subject ID is required");
    }

    const student = await Student.findOne(
      { userID: id },
      { state: 1, school: 1, grade: 1 },
    )
      .populate("school", "name")
      .populate("state", "name")
      .populate("grade", "name");

    const subject = await Subject.findOne({
      _id: subjectId,
    });

    const resp = await aiApis._userInput({
      userId: id,
      state: student.state.name?.toLowerCase(),
      schoolType: student.school.name?.toLowerCase(),
      grade: student.grade.name?.toLowerCase(),
      subject: subject.name?.toLowerCase(),
      userInput: searchInput.toLowerCase(),
    });

    let topics = [];

    if (resp?.match?.topics) {
      topics = Object.entries(resp?.match?.topics).map(
        ([topicName, subTopics]) => ({
          name: topicName,
          subTopics: subTopics,
        }),
      );
      resp.match.topics = topics;
    }
    if (resp?.match?.type === "competencyArea") {
      resp.match.type = "category";
    }

    if ("competencyArea" in resp.match) {
      resp.match.category = resp.match.competencyArea;
      delete resp.match.competencyArea;
    }

    const data = {
      subject: resp?.match?.subject,
      topic: resp?.match?.topic,
      category: resp?.match?.category,
      subtopic: resp?.match?.subtopic,
      isExisting: resp?.match ? true : false,
      text: resp?.match?.reasoning || "",
    };
    response.success(
      data,
      "Category and topics searched or created successfully",
    );
  } catch (error) {
    console.log(error?.response?.data?.error || error?.message);
    const errorMsg = error?.response?.data?.error?.includes("INVALID_ARGUMENT")
      ? "Invalid input provided"
      : error?.response?.data?.error || error?.message;
    response.error(errorMsg, error?.status);
  }
};

export const generateFlashcards = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { category, subjectId, topic, subtopic, numberOfCards, difficulty } =
      req.body;

    const validate = validateSchema(generateFlashCardSchema, {
      category,
      subjectId,
      topic,
      subtopic,
      numberOfCards,
      difficulty,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const student = await Student.findOne(
      { userID: id },
      { state: 1, school: 1, grade: 1 },
    )
      .populate("school", "name")
      .populate("state", "name")
      .populate("grade", "name");

    const subject = await Subject.findOne({
      _id: subjectId,
    });

    if (!subject) {
      return response.badRequest("Subject not found");
    }

    const resp = await aiApis._generateFlashcards({
      userId: id,
      state: student.state.name?.toLowerCase(),
      schoolType: student.school.name?.toLowerCase(),
      grade: student.grade.name?.toLowerCase(),
      subject: subject.name?.toLowerCase(),
      competencyArea: category,
      topic,
      subtopic,
      numberOfCards,
      difficulty,
    });
    const flashCard = new FlashCard({
      student: student?._id,
      setId: resp?.setId,
      flashcards: resp?.flashcards?.map((item) => {
        const { id, question, answer, type } = item;
        return { id, question, answer, type };
      }),
      category: resp?.metadata?.competencyArea,
      topic: resp?.metadata?.topic,
      subtopic: resp?.metadata?.subtopic,
      difficulty: resp?.metadata?.difficulty,
      state: student.state._id,
      school: student.school._id,
      grade: student.grade._id,
      subject: subject._id,
      totalCards: resp?.metadata?.totalCards,
      sessionId: crypto.randomUUID(),
    });
    await flashCard.save();

    response.success(flashCard, "FlashCard Set generated successfully");
  } catch (error) {
    console.log(error);

    response.error(
      error?.response?.data?.error || error.message,
      error?.status,
    );
  }
};

export const getLearningProfile = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;

    const resp = await aiApis._getLearningProfile(id);

    response.success(
      resp?.learningProfile,
      "Learning profile fetched successfully",
    );
  } catch (error) {
    response.error(
      error?.response?.data?.error || error.message,
      error?.status,
    );
  }
};

export const getFlashCards = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const {
      subject,
      search,
      category,
      topic,
      subtopic,
      page = 1,
      limit = 10,
    } = req.query;

    const student = await Student.findOne({ userID: id }, { _id: 1 });
    if (!student) {
      return response.error("Student not found");
    }

    const query = {
      student: student._id,
      setType: "repeat",
    };

    // Optional filters
    if (subject) query.subject = subject;
    if (category) query.category = category;
    if (topic) query.topic = topic;
    if (subtopic) query.subtopic = subtopic;

    // Search across category, topic, subtopic
    if (search) {
      const regex = new RegExp(search, "i"); // case-insensitive
      query.$or = [
        { category: { $regex: regex } },
        { topic: { $regex: regex } },
        { subtopic: { $regex: regex } },
      ];
    }

    // Pagination calculations
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [flashcards, total] = await Promise.all([
      FlashCard.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate("student", "studentFirstName studentLastName")
        .populate("school")
        .populate("state")
        .populate("grade")
        .populate("subject")
        .populate("category")
        .populate("topic")
        .populate("subtopic"),
      FlashCard.countDocuments(query),
    ]);

    response.success(
      {
        data: flashcards,
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
      },
      "Flashcards fetched successfully",
    );
  } catch (error) {
    response.error(error.message);
  }
};

export const trackFlashcardDirection = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { flashcardId, direction, setId, sessionId } = req.body;

    const validate = validateSchema(trackFlashcardDirectionSchema, {
      flashcardId,
      direction,
      setId,
      sessionId,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const student = await Student.findOne({ userID: id }, { _id: 1 });

    const data = await aiApis._trackFlashcardDirection({
      userId: id,
      flashcardId,
      setId,
      sessionId,
      swipeDirection: direction,
    });

    await FlashCard.updateOne(
      { setId: setId, student: student?._id },
      {
        totalCorrect: data?.stats?.totalCorrect || 0,
        totalIncorrect: data?.stats?.totalIncorrect || 0,
      },
    );

    response.success(data, "Flashcard direction tracked successfully");
  } catch (error) {
    response.error(
      error?.response?.data?.error || error.message,
      error?.status,
    );
  }
};

export const trackFlashcardDirectionBatch = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { flashcards, setId, sessionId } = req.body;

    const validate = validateSchema(trackFlashcardDirectionBatchSchema, {
      flashcards,
      setId,
      sessionId,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const student = await Student.findOne({ userID: id }, { _id: 1 });

    const data = await aiApis._trackFlashcardDirectionBatch({
      userId: id,
      setId,
      sessionId,
      swipeResults: flashcards?.map((item) => ({
        flashcardId: item.flashcardId,
        swipeDirection: item.direction,
      })),
    });

    await FlashCard.updateOne(
      { setId: setId, student: student?._id },
      {
        totalCorrect: data?.summary?.correct || 0,
        totalIncorrect: data?.summary?.incorrect || 0,
      },
    );

    response.success(data, "Flashcard direction tracked successfully");
  } catch (error) {
    response.error(
      error?.response?.data?.error || error.message,
      error?.status,
    );
  }
};

export const createManualFlashCard = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { flashcards, name, subjectId } = req.body;
    const validate = validateSchema(manualFlashCardSchema, {
      subjectId,
      flashcards,
      name,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const student = await Student.findOne({ userID: id }, { state: 1 });

    const flashCard = new FlashCard({
      subject: subjectId,
      setName: name,
      student: student?._id,
      flashcards: flashcards.map((item) => {
        const { question, answer } = item;
        return { question, answer };
      }),
      setId: crypto.randomUUID(),
      setType: "manual",
    });
    await flashCard.save();

    response.success(flashCard, "Manual flashcard created successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const updateManualFlashCard = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { setId } = req?.params;
    const { id } = req?.user;
    const { flashcards } = req.body;
    const student = await Student.findOne({ userID: id }, { state: 1 });

    const flashCard = await FlashCard.findOneAndUpdate(
      { _id: setId, student: student?._id },
      { flashcards },
    );

    response.success(flashCard, "Manual flashcard created successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const getManualFlashCards = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { subject, search, page = 1, limit = 10 } = req.query;

    const student = await Student.findOne({ userID: id }, { _id: 1 });
    const query = {
      student: student?._id,
      setType: "manual",
    };
    if (subject) {
      query.subject = subject;
    }

    if (search) {
      const regex = new RegExp(search, "i"); // case-insensitive
      query.setName = { $regex: regex };
    }
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [flashcards, total] = await Promise.all([
      FlashCard.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate("student", "studentFirstName studentLastName")
        .populate("subject"),
      FlashCard.countDocuments(query),
    ]);

    response.success(
      {
        data: flashcards,
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
      },
      "Manual flashcards fetched successfully",
    );
  } catch (error) {
    response.error(error.message);
  }
};

export const trackManualFlashcardDirection = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { direction, setId } = req.body;

    const validate = validateSchema(trackManualFlashcardDirectionSchema, {
      direction,
      setId,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const student = await Student.findOne({ userID: id }, { _id: 1 });

    await FlashCard.updateOne(
      { setId: setId, student: student?._id },
      {
        $inc: {
          totalCorrect: direction === "right" ? 1 : 0,
          totalIncorrect: direction === "left" ? 1 : 0,
        },
      },
    );

    response.success({}, "Flashcard direction tracked successfully");
  } catch (error) {
    response.error(
      error?.response?.data?.error || error.message,
      error?.status,
    );
  }
};
export const trackManualFlashcardDirectionBatch = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { flashcards, setId } = req.body;

    const validate = validateSchema(trackManualFlashcardDirectionBatchSchema, {
      flashcards,
      setId,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const student = await Student.findOne({ userID: id }, { _id: 1 });

    const totalCorrects = flashcards?.filter(
      (item) => item.direction === "right",
    ).length;
    const totalIncorrects = flashcards?.filter(
      (item) => item.direction === "left",
    ).length;

    await FlashCard.updateOne(
      { setId: setId, student: student?._id },
      {
        $inc: {
          totalCorrect: totalCorrects,
          totalIncorrect: totalIncorrects,
        },
      },
    );

    response.success({}, "Flashcard direction tracked successfully");
  } catch (error) {
    response.error(
      error?.response?.data?.error || error.message,
      error?.status,
    );
  }
};

export const generateSimulationExam = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { subjectId, duration, difficulty, category, topic } = req.body;

    if (!subjectId) {
      return response.badRequest("Subject ID is required");
    }

    const validate = validateSchema(generateExamSchema, {
      subjectId,
      duration,
      difficulty,
      topic,
      category,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const student = await Student.findOne(
      { userID: id },
      { state: 1, school: 1, grade: 1 },
    )
      .populate("school", "name")
      .populate("state", "name")
      .populate("grade", "name");

    const subject = await Subject.findOne({
      _id: subjectId,
    });

    if (!subject) {
      return response.badRequest("Subject not found");
    }

    const resp = await aiApis._generateSimulationExam({
      userId: id,
      state: student.state.name?.toLowerCase(),
      schoolType: student.school.name?.toLowerCase(),
      grade: student.grade.name?.toLowerCase(),
      subject: subject.name?.toLowerCase(),
      competencyArea: category,
      topic,
      examDuration: duration,
      difficulty,
    });

    response.success(resp?.exam, "Simulation exam generated successfully");
  } catch (error) {
    console.log(error);
    response.error(
      error?.response?.data?.error || error.message,
      error?.status,
    );
  }
};

export const evaluateSimulationExam = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { exam, answers } = req.body;

    if (!exam || !answers) {
      return response.badRequest("Exam Object and answers are required");
    }

    if (Object.keys(answers).length === 0) {
      return response.badRequest("Answers cannot be empty");
    }

    const resp = await aiApis._evaluateSimulationExam({
      userId: id,
      exam,
      answers,
    });

    const correctAnswers = resp?.results?.questionResults?.filter(
      (item) => item.correct,
    );

    const incorrectAnswers = resp?.results?.questionResults?.filter(
      (item) => !item.correct && item.userAnswer,
    );

    const skipped = resp?.results?.questionResults?.filter(
      (item) => !item?.userAnswer,
    );

    // response.success(resp, "Simulation exam evaluated successfully");
    response.success(
      {
        result: {
          questionResults: resp?.results?.questionResults,
          correct: correctAnswers?.length || 0,
          incorrect: incorrectAnswers?.length || 0,
          skipped: skipped?.length || 0,
          total: resp?.results?.questionResults?.length || 0,
        },
      },
      "Simulation exam evaluated successfully",
    );
  } catch (error) {
    response.error(
      error?.response?.data?.error || error.message,
      error?.status,
    );
  }
};

export const evaluateExamSimulationSingle = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { exam, answer, questionId } = req.body;

    if (!exam || !answer) {
      return response.badRequest("Exam Object and answer are required");
    }

    if (!questionId) {
      return response.badRequest("Question ID is required");
    }

    const solutions = Object.values(exam?.solutions || []).reduce(
      (acc, solution) => {
        acc[solution.questionId] = "skipped";
        return acc;
      },
      {},
    );
    console.log({
      ...solutions,
      [questionId]: `${answer}`,
    });

    const resp = await aiApis._evaluateSimulationExam({
      userId: id,
      exam,
      answers: {
        ...solutions,
        [questionId]: `${answer}`,
      },
    });

    const correctAnswers = resp?.results?.questionResults?.filter(
      (item) => item.correct,
    );

    const incorrectAnswers = resp?.results?.questionResults?.filter(
      (item) => !item.correct && item.userAnswer,
    );

    const skipped = resp?.results?.questionResults?.filter(
      (item) => !item?.userAnswer,
    );

    const givenQuestion = resp?.results?.questionResults?.find(
      (item) => item?.questionId === questionId,
    );
    const examSolution = exam?.solutions?.find(
      (item) => item?.questionId === questionId,
    );

    response.success(
      {
        result: {
          questionResult: givenQuestion,
          solution: examSolution,
          correct: correctAnswers?.length || 0,
          incorrect: incorrectAnswers?.length || 0,
          skipped: skipped?.length || 0,
        },
      },
      "Simulation exam evaluated successfully",
    );
  } catch (error) {
    response.error(
      error?.response?.data?.error || error.message,
      error?.status,
    );
  }
};

export const getAnalytics = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;

    const analyticsData = await aiApis._getAnalytics(id);

    response.success(analyticsData, "Analytics fetched successfully");
  } catch (error) {
    console.log(error);

    response.error(
      error?.response?.data?.message || error.message,
      error?.status,
    );
  }
};

export const getPrognosis = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;

    const prognosisData = await aiApis._getPrognosis(id);

    response.success(prognosisData, "Prognosis fetched successfully");
  } catch (error) {
    console.log(error);

    response.error(
      error?.response?.data?.message || error.message,
      error?.status,
    );
  }
};

export const mixFlashcards = async (req, res) => {
  const response = new ApiResponse(res);

  try {
    const { id } = req.user; // student user id
    const { flashcardId } = req.params; // single FlashCard document id

    if (!flashcardId) {
      return response.badRequest("Flashcard ID is required");
    }

    // Find the student
    const student = await Student.findOne({ userID: id }, { _id: 1 });
    if (!student) {
      return response.badRequest("Student not found");
    }

    // Find the flashcard document
    const flashcardDoc = await FlashCard.findOne({
      _id: flashcardId,
      student: student._id,
    });

    if (!flashcardDoc) {
      return response.badRequest("Flashcard not found");
    }

    // Shuffle the flashcards array using Fisher-Yates
    const shuffledFlashcards = [...flashcardDoc.flashcards];
    for (let i = shuffledFlashcards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledFlashcards[i], shuffledFlashcards[j]] = [
        shuffledFlashcards[j],
        shuffledFlashcards[i],
      ];
    }

    // Update the flashcards array in the document
    flashcardDoc.flashcards = shuffledFlashcards;
    await flashcardDoc.save();

    response.success(flashcardDoc, "Flashcards shuffled successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const deleteFlashCardSet = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const { flashcardId } = req.params;
    if (!flashcardId) {
      return response.badRequest("Flashcard ID is required");
    }
    const student = await Student.findOne({ userID: id }, { _id: 1 });
    if (!student) {
      return response.badRequest("Student not found");
    }

    const flashcardDoc = await FlashCard.findOneAndDelete({
      _id: flashcardId,
      student: student._id,
    });
    if (!flashcardDoc) {
      return response.badRequest("Flashcard not found");
    }
    response.success({}, "Flashcard set deleted successfully");
  } catch (error) {
    response.error(error.message);
  }
};
