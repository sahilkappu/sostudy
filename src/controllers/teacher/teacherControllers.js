import Group from "../../models/groupModel.js";
import Teacher from "../../models/teacherModel.js";
import ApiResponse from "../../utils/ApiResponse.js";

export const getTeacherGroups = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    let params = req.query;
    const { _id } = req.user;
    const teacher = await Teacher.findOne({ userID: _id }, { _id: 1 });
    if (!teacher) {
      return response.notFound("Teacher not found");
    }
    let query = {
      teacherId: teacher._id,
    };
    if (params.subject) {
      query.subject = params.subject;
    }
    if (params.school) {
      query.school = params.school;
    }
    if (params.grade) {
      query.grade = params.grade;
    }
    if (params.search) {
      query.title = { $regex: params.search, $options: "i" };
    }
    const groups = await Group.find(query)
      .populate("subject")
      .populate("school")
      .populate("grade")
      .populate("students");
    response.success(groups, "Groups fetched successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const getAssignedStudents = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { _id } = req.user;
    const teacher = await Teacher.findOne(
      { userID: _id },
      { assigned_students: 1 }
    )
      .populate("assigned_students.students")
      .populate("assigned_students.subject");
    if (!teacher) {
      return response.notFound("Teacher not found");
    }

    response.success(
      teacher.assigned_students,
      "Assigned Students fetched successfully"
    );
  } catch (error) {
    response.error(error.message);
  }
};

export const getTeacherSubjects = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { _id } = req.user;
    const teacher = await Teacher.findOne(
      { userID: _id },
      { subjects: 1 }
    ).populate("subjects.subject");
    if (!teacher) {
      return response.notFound("Teacher not found");
    }

    response.success(
      teacher.subjects,
      "Assigned Students fetched successfully"
    );
  } catch (error) {
    response.error(error.message);
  }
};
