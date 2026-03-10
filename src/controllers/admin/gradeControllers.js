import Grade from "../../models/gradeModel.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { isValidObjectId, validateSchema } from "../../helpers/validators.js";
import { gradeSchema } from "../../utils/validationSchemas.js";

// Create a new grade
export const createGrade = async (req, res) => {
  const respoonse = new ApiResponse(res);
  try {
    const { name, schools, status } = req.body;

    const validate = validateSchema(gradeSchema, { name, schools });
    if (!validate.valid) {
      return respoonse.badRequest(validate.errors);
    }
    const isValid = isValidObjectId(schools);
    if (!isValid) {
      return respoonse.badRequest("Invalid school ID");
    }

    // Create a new grade
    const grade = new Grade({ name, status, schools });
    await grade.save();

    respoonse.success(grade, "Grade created successfully", 201);
  } catch (error) {
    if (error.code === 11000) {
      return respoonse.conflict("Grade already exists");
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get all grades
export const getGrades = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const grades = await Grade.find().populate("schools"); // Populate school details

    response.success(grades, "Grades retrieved successfully", 200);
  } catch (error) {
    // console.log(error);

    res.status(500).json({ success: false, message: error.message });
  }
};

// Get a single grade by ID
export const getGradeById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const grade = await Grade.findById(req.params.id).populate("schools");

    if (!grade) {
      return response.notFound("Grade not found");
    }

    response.success(grade, "Grade retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

// Update a grade
export const updateGrade = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { name, status, schools } = req.body;
    const grade = await Grade.findByIdAndUpdate(
      req.params.id,
      { name, status, schools },
      { new: true, runValidators: true }
    ).populate("schools");

    if (!grade) {
      return response.notFound("Grade not found");
    }

    response.success(grade, "Grade updated successfully", 200);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete a grade
export const deleteGrade = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const grade = await Grade.findByIdAndDelete(req.params.id);

    response.success(grade, "Grade deleted successfully", 200);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
