import Subject from "../../models/subjectModel.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { deleteFile } from "../../utils/index.js";

// Create a new subject
export const createSubject = async (req, res) => {
  const response = new ApiResponse(res);
  const { name, status, type } = req.body;
  const image = req.files?.image[0]?.url;
  try {
    if (!image) {
      return response.badRequest("Image is required");
    }

    const checkSubject = await Subject.findOne({ name, type });
    if (checkSubject) {
      return response.conflict("Subject already exists");
    }
    const newSubject = new Subject({ name, status, image, type });
    await newSubject.save();
    response.success(newSubject, "Subject created successfully", 201);
  } catch (error) {
    if (image) {
      await deleteFile(image);
    }
    if (error?.code === 11000) {
      return response.conflict("Subject name already exists");
    }
    response.error(error.message, 500);
  }
};

// Get all subjects
export const getAllSubjects = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const subjects = await Subject.find();

    response.success(subjects, "Subjects retrieved successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

// Get a single subject by ID
export const getSubjectById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const subject = await Subject.findById(id);

    if (!subject) {
      return response.notFound("Subject not found");
    }

    response.success(subject, "Subject retrieved successfully", 200);
  } catch (error) {
    response.error(error.message, 500);
  }
};

// Update a subject by ID
export const updateSubjectById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const { name, status, type } = req.body;
    const image = req.files?.image[0]?.url;
    let updates = { name, status, type };
    if (image) {
      updates = { ...updates, image };
    }

    const subject = await Subject.findByIdAndUpdate(id, updates, {
      runValidators: true,
    });

    if (!subject) {
      return response.notFound("Subject not found");
    }

    if (subject.image && image) {
      await deleteFile(subject.image);
    }

    response.success(null, "Subject updated successfully", 200);
  } catch (error) {
    response.error(error.message, 500);
  }
};

// Delete a subject by ID
export const deleteSubjectById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const subject = await Subject.findByIdAndDelete(id);

    if (!subject) {
      return response.notFound("Subject not found");
    }
    if (subject.image) {
      await deleteFile(subject.image);
    }
    response.success(null, "Subject deleted successfully", 200);
  } catch (error) {
    response.error(error.message, 500);
  }
};
