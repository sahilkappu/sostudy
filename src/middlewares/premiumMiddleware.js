import Student from "../models/studentModel.js";
import ApiResponse from "../utils/ApiResponse.js";

export const checkPremiumStudent = async (req, res, next) => {
  const response = new ApiResponse(res);
  try {
    const user = req.user;

    const userId = req.user.id; // assuming you set req.user in your auth middleware

    if (!userId) {
      return response.unauthorized("Unauthorized Access");
    }

    const student = await Student.findOne({ userID: userId });

    if (!student) {
      return response.notFound("Student not found");
    }

    // Check if premium is approved
    if (student.premium !== "approved") {
      return response.forbidden(
        "Access denied. Premium subscription required."
      );
    }
    req.user = user;
    next();
  } catch (error) {
    console.error("Error in checkPremiumStudent middleware:", error);
    response.error(error?.message || "Internal server error");
  }
};
