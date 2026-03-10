import TeacherSickNote from "../../models/teacherSickNote.js";
import ApiResponse from "../../utils/ApiResponse.js";

export const uploadSickNote = async (req, res) => {
  const response = new ApiResponse(res);
  const { _id } = req?.user;
  try {
    const { start_date, end_date } = req.body;
    sick_note = req.files?.sick_note[0]?.url;
    // Create a new sick note
    const newSickNote = new TeacherSickNote({
      teacherId: _id,
      sickNote: sick_note,
      startDate: start_date,
      endDate: end_date,
    });

    await newSickNote.save();

    response.success(newSickNote, "Sick note created successfully.", 201);
  } catch (error) {
    response.error(error.message);
  }
};

export const getTeacherSickNotes = async (req, res) => {
  const response = new ApiResponse(res);
  const { _id } = req.user;
  try {
    const { type } = req.query;
    const query = { teacherId: _id };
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
