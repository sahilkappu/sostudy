import { validateSchema } from "../../helpers/validators.js";
import MappedSchool from "../../models/MappedSchools.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { deleteFile } from "../../utils/index.js";
import {
  mappedSchoolSchema,
  mappingSchema,
} from "../../utils/validationSchemas.js";

export const getMappedSchools = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const mappedSchools = await MappedSchool.find({
      state: id,
    })
      .populate("state")
      .populate("mappings.mappedSchool.school")
      .populate("mappings.mappedSchool.grade");
    response.success(mappedSchools, "Mapped schools fetched successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

export const addMappedSchool = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { state, name, gradeStart, gradeEnd } = req.body;

    const { image } = req.files;
    const validate = validateSchema(mappedSchoolSchema, {
      state,
      name,
      gradeStart,
      gradeEnd,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    if (!image || !image[0]?.url) {
      return response.badRequest("Please upload a school image");
    }
    let grades = [];
    for (let i = Number(gradeStart); i <= Number(gradeEnd); i++) {
      grades.push(i);
    }

    const mappedSchool = await MappedSchool.create({
      state,
      grades,
      name,
      image: image[0]?.url,
    });
    response.success(mappedSchool, "Mapped school created successfully", 201);
  } catch (error) {
    response.error(error?.message);
  }
};

export const deleteMappedSchool = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const school = await MappedSchool.findByIdAndDelete(id);
    if (!school) {
      return response.badRequest("School already deleted");
    }
    if (school.image) {
      await deleteFile(school.image);
    }

    response.success(null, "School deleted successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

export const updateMappedSchool = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const { name, gradeStart, gradeEnd } = req.body;
    const { image } = req.files;
    let grades = [];

    for (let i = Number(gradeStart); i <= Number(gradeEnd); i++) {
      grades.push(i);
    }

    let updates = { name, grades };
    if (image) {
      updates = { ...updates, image: image[0]?.url };
    }

    const updatedSchool = await MappedSchool.findByIdAndUpdate(id, updates, {
      runValidators: true,
    });

    if (!updatedSchool) {
      return response.notFound("School not found");
    }

    if (updatedSchool.image && image) {
      await deleteFile(updatedSchool.image);
    }

    response.success(null, "School updated successfully", 200);
  } catch (error) {
    console.log(error);
    response.error(error?.message);
  }
};

export const addMappedSchoolMapping = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const { school, grade, mappedGrade } = req.body;
    const mappedSchool = {
      school,
      grade: mappedGrade,
    };

    const validate = validateSchema(mappingSchema, {
      school,
      grade,
      mappedGrade,
    });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const mappedSchoolData = await MappedSchool.findById(id);
    if (!mappedSchoolData) {
      return response.notFound("Mapped school not found");
    }

    mappedSchoolData.mappings.push({ mappedSchool, grade });
    await mappedSchoolData.save();

    response.success(null, "Mapped school mapping added successfully", 200);
  } catch (error) {
    console.log(error);
    response.error(error?.message);
  }
};

export const getMappedSchoolsWithUnmappedGrades = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;

    const query = { state: id };

    const schools = await MappedSchool.find(query)
      .populate("state")
      .populate("mappings.mappedSchool.school");

    const formattedSchools = schools.map((school) => {
      const allGrades = school.grades || [];
      const mappedGrades = school.mappings?.map((m) => m.grade) || [];

      const unmappedGrades = allGrades.filter(
        (grade) => !mappedGrades.includes(grade)
      );

      return {
        _id: school._id,
        name: school.name,
        state: school.state,
        image: school.image,
        unmappedGrades,
      };
    });

    response.success(
      formattedSchools,
      "Mapped schools with unmapped grades",
      200
    );
  } catch (error) {
    console.log(error);
    response.error(error?.message);
  }
};

export const deleteMapping = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id, mappingid } = req.params;

    const updatedSchool = await MappedSchool.findByIdAndUpdate(
      id,
      {
        $pull: { mappings: { _id: mappingid } },
      },
      { new: true }
    );

    if (!updatedSchool) {
      return response.notFound("Mapped school not found");
    }
    response.success(null, "Mapping deleted successfully", 200);
  } catch (error) {
    console.log(error);
    response.error(error?.message);
  }
};
