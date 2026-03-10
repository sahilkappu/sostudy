import ApiResponse from "../../utils/ApiResponse.js";
import Student from "../../models/studentModel.js";
import RequestExtraLesson from "../../models/requestExtraLessonModel.js";
import { validateSchema } from "../../helpers/validators.js";
import { requestExtraLessonSchema } from "../../utils/validationSchemas.js";

export const requestFreeLesson = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const { teacherId, time, date, subject, duration, message } = req.body;

    const student = await Student.findOne({ userID: id }, { _id: 1 });
    if (!student) {
      return response.error("Student not found");
    }

    const validate = validateSchema(requestExtraLessonSchema, {
      teacherId,
      time,
      date,
      subject,
      duration,
      message,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const lesson = await RequestExtraLesson.create({
      message,
      duration,
      subject,
      time,
      date,
      requestedBy: student._id,
      requestedTo: teacherId,
    });

    response.success(lesson, "Extra Lesson Requested successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const getExtraLessons = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;

    const student = await Student.findOne({ userID: id }, { _id: 1 });
    if (!student) {
      return response.error("Student not found");
    }

    const lessons = await RequestExtraLesson.find({
      requestedBy: student._id,
    })
      .populate("subject")
      .populate("requestedTo", "-availability -assigned_students")
      .populate("requestedBy", "-availability -assigned_teachers")
      .sort({ createdAt: -1 });

    response.success(lessons);
  } catch (error) {
    response.error(error.message);
  }
};
