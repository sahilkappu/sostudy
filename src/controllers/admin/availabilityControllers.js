import Student from "../../models/studentModel.js";
import Teacher from "../../models/teacherModel.js";
import ApiResponse from "../../utils/ApiResponse.js";

export const createOrUpdateAvailability = async (req, res) => {
  const response = new ApiResponse(res);
  const { availability } = req.body;
  const { id } = req.params;

  try {
    // Validate incoming data
    if (!Array.isArray(availability) || availability.length === 0) {
      return response.badRequest("Invalid data. Please provide availability.");
    }

    // Ensure each entry in the availability array is valid
    for (const entry of availability) {
      if (
        !entry.day ||
        !entry.from ||
        !entry.to ||
        typeof entry.available !== "boolean"
      ) {
        return response.badRequest(
          "Each availability entry must include day, from, to, and available fields."
        );
      }
    }

    // Fetch the student record
    const student = await Student.findById(id);
    if (!student) {
      return response.notFound("Student not found.");
    }

    // Update or create availability
    student.availability = availability;
    await student.save();

    return response.success(
      student.availability,
      "Availability updated successfully."
    );
  } catch (error) {
    response.error(
      error.message || "An error occurred while processing availability."
    );
  }
};

const dayTextMap = {
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
  7: "Sunday",
};

export const getAvailability = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;

  try {
    // Fetch the student record
    const student = await Student.findById(id).lean();

    if (!student) {
      return response.notFound("Student not found.");
    }

    if (!student.availability || student.availability.length === 0) {
      return response.notFound("Availability not found.");
    }

    // Add `day_text` to each availability item
    const updatedAvailability = student.availability.map((item) => ({
      ...item,
      day_text: dayTextMap[item.day] || null, // Add day_text based on day
    }));

    response.success(updatedAvailability, "Availability fetched successfully.");
  } catch (error) {
    response.error(
      error.message || "An error occurred while fetching availability."
    );
  }
};

export const updateTeacherAvailability = async (req, res) => {
  const response = new ApiResponse(res);
  const { availability } = req.body;
  const { id } = req.params;

  try {
    // Validate incoming data
    if (!Array.isArray(availability) || availability.length === 0) {
      return response.badRequest("Invalid data. Please provide availability.");
    }

    // Ensure each entry in the availability array is valid
    for (const entry of availability) {
      if (
        !entry.day ||
        !entry.from ||
        !entry.to ||
        typeof entry.available !== "boolean"
      ) {
        return response.badRequest(
          "Each availability entry must include day, from, to, and available fields."
        );
      }
    }

    // Fetch the student record
    const teacher = await Teacher.findById(id);
    if (!teacher) {
      return response.notFound("Teacher not found.");
    }

    // Update or create availability
    teacher.availability = availability;
    await teacher.save();

    return response.success(
      teacher.availability,
      "Availability updated successfully."
    );
  } catch (error) {
    response.error(
      error.message || "An error occurred while processing availability."
    );
  }
};

export const getTeacherAvailability = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;

  try {
    // Fetch the student record
    const teacher = await Teacher.findById(id).lean();

    if (!teacher) {
      return response.notFound("Teacher not found.");
    }

    if (!teacher.availability || teacher.availability.length === 0) {
      return response.notFound("Availability not found.");
    }

    // Add `day_text` to each availability item
    const updatedAvailability = teacher.availability.map((item) => ({
      ...item,
      day_text: dayTextMap[item.day] || null, // Add day_text based on day
    }));

    response.success(updatedAvailability, "Availability fetched successfully.");
  } catch (error) {
    response.error(
      error.message || "An error occurred while fetching availability."
    );
  }
};
