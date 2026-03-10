import ApiResponse from "../../utils/ApiResponse.js";
import Student from "../../models/studentModel.js";
import { validateSchema } from "../../helpers/validators.js";
import { todoSchema } from "../../utils/validationSchemas.js";
import Todo from "../../models/todosModal.js";
import { aiApis } from "../../services/aiApiService.js";
import Subject from "../../models/subjectModel.js";
export const addTodo = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const { type, subject, category_and_topics, due_date, description, note } =
      req.body;
    const validate = validateSchema(todoSchema, {
      type,
      subject,
      category_and_topics,
      due_date,
      note,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const student = await Student.findOne({ userID: id });
    if (!student) {
      return response.notFound("Student not found");
    }

    const todo = await Todo.create({
      student: student._id,
      type,
      subject,
      category_and_topics,
      due_date,
      description,
      note,
    });

    response.success(todo, "Todo created successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const getTodos = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const { subject, type, status } = req.query;

    const student = await Student.findOne({ userID: id });

    if (!student) {
      return response.notFound("Student not found");
    }

    const query = { student: student._id, status: "pending" };
    if (subject) query.subject = subject;
    if (type) query.type = type;
    if (status) query.status = status;

    const todos = await Todo.find(query)
      .populate("subject")
      .populate("student", "-availability -assigned_teachers");

    response.success(todos);
  } catch (error) {
    response.error(error.message);
  }
};

export const getTodo = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const { id: todoId } = req.params;

    const student = await Student.findOne({ userID: id });

    if (!student) {
      return response.notFound("Student not found");
    }

    const todo = await Todo.findOne({ _id: todoId, student: student._id })
      .populate("subject")
      .populate("student", "-availability -assigned_teachers");

    if (!todo) {
      return response.notFound("Todo not found");
    }

    response.success(todo);
  } catch (error) {
    response.error(error.message);
  }
};

export const markTodoasCompleted = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const { id: todoId } = req.params;

    const student = await Student.findOne({ userID: id });

    if (!student) {
      return response.notFound("Student not found");
    }

    const todo = await Todo.findOne({ _id: todoId, student: student._id });

    if (!todo) {
      return response.notFound("Todo not found");
    }

    todo.status = "completed";
    todo.completed_at = new Date();
    await todo.save();

    response.success(todo, "Todo marked as completed");
  } catch (error) {
    response.error(error.message);
  }
};

export const deleteTodo = async (req, res) => {
  const response = new ApiResponse(res);

  try {
    const { id: userId } = req.user;
    const { ids } = req.body; // <-- Expect array of todo IDs

    if (!Array.isArray(ids) || ids.length === 0) {
      return response.badRequest("No todo IDs provided");
    }

    const student = await Student.findOne({ userID: userId });

    if (!student) {
      return response.notFound("Student not found");
    }

    // Delete all todos that match the IDs AND belong to this student
    const deleteResult = await Todo.deleteMany({
      _id: { $in: ids },
      student: student._id,
    });

    if (deleteResult.deletedCount === 0) {
      return response.notFound("No matching Todos found to delete");
    }

    response.success(
      { deleted: deleteResult.deletedCount },
      "Todos deleted successfully"
    );
  } catch (error) {
    response.error(error.message);
  }
};

export const getTodoStats = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;

    const student = await Student.findOne({ userID: id }, { _id: 1 });

    if (!student) {
      return response.notFound("Student not found");
    }

    const classworkPending = await Todo.countDocuments({
      type: "classwork",
      status: "pending",
      student: student._id,
    });
    const classworkCompleted = await Todo.countDocuments({
      type: "classwork",
      status: "completed",
      student: student._id,
    });
    const learningGoalPending = await Todo.countDocuments({
      type: "learning-goal",
      status: "pending",
      student: student._id,
    });
    const learningGoalCompleted = await Todo.countDocuments({
      type: "learning-goal",
      status: "completed",
      student: student._id,
    });

    const stats = {
      classwork: {
        pending: classworkPending,
        completed: classworkCompleted,
      },
      learningGoal: {
        pending: learningGoalPending,
        completed: learningGoalCompleted,
      },
    };

    response.success(stats, "Todo stats fetched successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const updateDueDate = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const { id: todoId } = req.params;
    const { due_date } = req.body;
    if (!due_date) {
      return response.badRequest("Due date is required");
    }
    const student = await Student.findOne({ userID: id });

    if (!student) {
      return response.notFound("Student not found");
    }

    const todo = await Todo.findOne({ _id: todoId, student: student._id });

    const currentDate = new Date();
    const dueDate = new Date(due_date);
    if (dueDate < currentDate) {
      return response.badRequest("Due date cannot be in the past");
    }
    if (todo.status === "completed") {
      return response.badRequest("Todo is already completed");
    }

    if (!todo) {
      return response.notFound("Todo not found");
    }

    todo.due_date = dueDate;

    await todo.save();

    response.success(todo, "Due date updated successfully");
  } catch (error) {
    response.error(error.message);
  }
};

// const categriesData = [
//   {
//     category: "Cell Division",
//     topics: [
//       "Mitosis",
//       "Meiosis",
//       "Cytokinesis",
//       "Cell Cycle",
//       "Cell Division",
//     ],
//   },
//   {
//     category: "Microbiology",
//     topics: ["Bacteria", "Viruses", "Fungi", "Protozoa", "Algae"],
//   },
//   {
//     category: "Genetics",
//     topics: ["DNA", "RNA", "Genes", "Chromosomes", "Genetic Mutations"],
//   },
// ];

export const getCategoryAndTopics = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req?.user;
    const { subjectId } = req.params;
    if (!subjectId) {
      return response.badRequest("Subject ID is required");
    }

    const student = await Student.findOne(
      { userID: id },
      { state: 1, school: 1, grade: 1 }
    )
      .populate("school", "name")
      .populate("state", "name")
      .populate("grade", "name");

    const subject = await Subject.findOne({
      _id: subjectId,
    });

    const resp = await aiApis._getTopics(
      student.state.name?.toLowerCase(),
      student.school.name?.toLowerCase(),
      student.grade.name?.toLowerCase(),
      subject.name?.toLowerCase()
    );
    const data = resp?.competencyAreas;
    const convertToCategoryTopicFormat = (data) => {
      return Object.entries(data).map(([category, topicsObj]) => ({
        category,
        topics: Object.keys(topicsObj),
      }));
    };

    const categoriesData = convertToCategoryTopicFormat(data);

    response.success(
      categoriesData,
      "Categories and topics fetched successfully"
    );
  } catch (error) {
    if (error?.status === 404) {
      return response.success([], "Categories and topics fetched successfully");
    }
    response.error(error.message);
  }
};

export const updateGradeNote = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const { id: todoId } = req.params;
    const { grade } = req.body;
    if (!grade) {
      return response.badRequest("Grade note is required");
    }
    if (isNaN(grade)) {
      return response.badRequest("Grade note must be a number");
    }
    if (grade < 1 || grade > 6) {
      return response.badRequest("Grade note must be between 1 and 6");
    }

    const student = await Student.findOne({ userID: id });

    if (!student) {
      return response.notFound("Student not found");
    }

    const todo = await Todo.findOne({ _id: todoId, student: student._id });

    if (!todo) {
      return response.notFound("Todo not found");
    }

    todo.grade = grade;

    await todo.save();

    response.success(todo, "Grade note updated successfully");
  } catch (error) {
    response.error(error.message);
  }
};
