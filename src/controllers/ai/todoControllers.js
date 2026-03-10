import Student from "../../models/studentModel.js";
import Todo from "../../models/todosModal.js";
import ApiResponse from "../../utils/ApiResponse.js";

export const getTodos = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const todos = await Todo.find();
    response.success(todos, "Todos fetched successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const getTodoForStudent = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const query = { $or: [{ _id: id }, { userID: id }] };
    const student = await Student.findOne(query);

    const todos = await Todo.find({ student: student._id });
    response.success(todos, "Todos fetched successfully");
  } catch (error) {
    response.error(error.message);
  }
};
