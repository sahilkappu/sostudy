import {
  isValidObjectId,
  validateSchema,
} from "../../../helpers/validators.js";
import Group from "../../../models/groupModel.js";
import Teacher from "../../../models/teacherModel.js";
import ApiResponse from "../../../utils/ApiResponse.js";
import { assignGroupTeacherSchema } from "../../../utils/validationSchemas.js";

export const getGroups = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const resp = await Group.find()
      .populate("teacherId")
      .populate("subject")
      .populate("school")
      .populate("grade")
      .populate({
        path: "students",
        populate: {
          path: "userID", // Field to populate within each student
          select: "-password",
        },
      });

    response.success(resp, "Groups fetched successfully");
  } catch (error) {
    response.error(error?.message);
  }
};

export const assignTeacher = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  const { teacher_id } = req.body;
  try {
    const isValid = isValidObjectId(id);
    if (!isValid) {
      return response.badRequest("Group Id must be a valid ObjectId");
    }
    const validate = validateSchema(assignGroupTeacherSchema, { teacher_id });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const group = await Group.findOneAndUpdate(
      { _id: id },
      { teacherId: teacher_id },
      { new: true }
    );

    response.success(group, "Teacher Assigned Successfully");
  } catch (error) {
    response.error(error?.message);
  }
};

export const getGroupById = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  try {
    const resp = await Group.findOne({ _id: id })
      .populate("teacherId")
      .populate("subject")
      .populate("school")
      .populate("grade")
      .populate("students")
      .populate("students.userID");

    response.success(resp, "Groups fetched successfully");
  } catch (error) {
    response.error(error?.message);
  }
};

export const getTeachersForGroup = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const group = await Group.findOne({ _id: id });

    if (!group) {
      return response.notFound("Group not found");
    }

    const subject = group.subject;
    const grade = group.grade;
    const school = group.school;
    const sessions = group.weeklySessions;

    const assignedTeacherIds = await Group.distinct("teacherId");

    const teachers = await Teacher.find({
      _id: { $nin: assignedTeacherIds }, // Exclude assigned teachers
      subjects: {
        $elemMatch: {
          subject: subject,
          school: school,
          grade: grade,
        },
      },
      "tariff.remaining": { $gte: sessions },
    });

    response.success(teachers, "Teachers fetched successfully");
  } catch (error) {
    response.error(error?.message);
  }
};
