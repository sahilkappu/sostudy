import School from "../../models/schoolModel.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { deleteFile } from "../../utils/index.js";

// Create a new school
export const createSchool = async (req, res) => {
  const response = new ApiResponse(res);
  const { name, status } = req.body;
  const { image, image_active } = req.files;
  try {
    if (!image || !image[0]?.url) {
      return response.badRequest("Please upload a school image");
    }
    if (!image_active || !image_active[0]?.url) {
      return response.badRequest("Please upload a school active image");
    }
    const newSchool = new School({
      name,
      status,
      image: image[0]?.url,
      image_active: image_active[0]?.url,
    });
    await newSchool.save();
    response.success(newSchool, "School created successfully", 201);
  } catch (error) {
    if (image) {
      await deleteFile(image[0]?.url);
    }
    if (image_active) {
      await deleteFile(image_active[0]?.url);
    }
    if (error?.code === 11000) {
      return response.conflict("School name already exists");
    }
    response.error(error.message);
  }
};

// Get all schools
export const getAllSchools = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const schools = await School.find();
    response.success(schools, "Schools retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

// Get a single school by ID
export const getSchoolById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const school = await School.findById(id);

    if (!school) {
      return response.notFound("School not found");
    }

    response.success(school, "School retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

// Update a school by ID
export const updateSchoolById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const { name, status } = req.body;
    const { image, image_active } = req.files;
    let updates = { name, status };
    if (image) {
      updates = { ...updates, image: image[0]?.url };
    }

    if (image_active) {
      updates = { ...updates, image_active: image_active[0]?.url };
    }

    const school = await School.findByIdAndUpdate(id, updates, {
      runValidators: true,
    });

    if (!school) {
      return response.notFound("School not found");
    }

    if (school.image && image) {
      await deleteFile(school.image);
    }

    if (school.image_active && image_active) {
      await deleteFile(school.image_active);
    }

    response.success(null, "School updated successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

// Delete a school by ID
export const deleteSchoolById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const school = await School.findByIdAndDelete(id);
    if (school.image) {
      await deleteFile(school.image);
    }
    if (school.image_active) {
      await deleteFile(school.image_active);
    }
    response.success(null, "School deleted successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};
