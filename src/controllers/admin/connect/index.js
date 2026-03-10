import TeacherSickNote from "../../../models/teacherSickNote.js";
import ApiResponse from "../../../utils/ApiResponse.js";

export const getSickNotes = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { type } = req.query;
    const query = {};
    const currentDate = new Date();
    if (type === "current") {
      query.startDate = { $lte: currentDate };
      query.endDate = { $gte: currentDate };
    }

    const sickNotes = await TeacherSickNote.find(query).populate(
      "teacherId",
      "-password"
    );
    response.success(sickNotes, "Notes fetched successfully");
  } catch (error) {
    response.error(error?.message);
  }
};
