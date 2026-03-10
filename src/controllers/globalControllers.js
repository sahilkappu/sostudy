import stripe from "../config/stripe.js";
import { isValidObjectId, validateSchema } from "../helpers/validators.js";
import ConnectedSubject from "../models/connectedSubjectModal.js";
import Document from "../models/documentModel.js";
import Grade from "../models/gradeModel.js";
import MappedSchool from "../models/MappedSchools.js";
import School from "../models/schoolModel.js";
import Settings from "../models/settingModel.js";
import State from "../models/stateModel.js";
import Student from "../models/studentModel.js";

import Subject from "../models/subjectModel.js";
import ApiResponse from "../utils/ApiResponse.js";
import { getConnectedSubjectSchema } from "../utils/validationSchemas.js";

export const getMappedSchoolsGlobal = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const mappedSchools = await MappedSchool.find({
      state: id,
    })
      .populate("state")
      .populate("mappings.mappedSchool.school")
      .populate("mappings.mappedSchool.grade");
    const allSchools = mappedSchools?.filter(
      (school) => school.mappings?.length > 0
    );
    response.success(allSchools, "Mapped schools fetched successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

export const getGrades = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { schoolId } = req.params;
    if (!schoolId) {
      return res
        .status(400)
        .json({ success: false, message: "Please provide a school ID" });
    }
    if (!isValidObjectId(schoolId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid school ID" });
    }
    const grades = await Grade.find({
      schools: { $in: [schoolId] },
      status: true,
    });

    if (grades.length === 0) {
      return res
        .status(404)
        .json({ message: "No grades found for this school" });
    }

    response.success(grades, "Grades retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

export const getSchools = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const schools = await School.find({
      status: true,
    });

    response.success(schools, "Schools retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

export const getStates = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const states = await State.find({
      status: true,
    });

    response.success(states, "States retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};
export const getSubjects = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const states = await Subject.find(
      {
        status: true,
      },
      { status: 0 }
    );

    response.success(states, "States retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

export const getSubjectsForStudent = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { state, grade, school } = req.body;
    const validate = validateSchema(getConnectedSubjectSchema, {
      state: state,
      grade: grade,
      school: school,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const subjects = await ConnectedSubject.find(
      {
        states: { $in: [state] },
        grades: { $in: [grade] },
        school: school,
      },
      { subject: 1 }
    ).populate("subject");

    const onlySubjects = subjects.map((subject) => subject.subject);

    response.success(onlySubjects, "Subjects retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

export const getAiSubjects = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const userId = req?.user?.id;

    const student = await Student.findOne(
      { userID: userId },
      { aiSubjects: 1 }
    ).populate("aiSubjects");

    response.success(
      student.aiSubjects,
      "Subjects retrieved successfully",
      200
    );
  } catch (error) {
    response.error(error.message);
  }
};

export const getAllPagesData = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const data = await Settings.findOne({}, { _id: 0, __v: 0 });

    const { privacy_policy, data_protection, login_images } = data;
    const pagesData = {
      privacy_policy: {
        data: privacy_policy,
        last_updated: data.privacy_policy_last_updated,
      },
      data_protection: {
        data: data_protection,
        last_updated: data.data_protection_last_updated,
      },
      login_images,
    };

    response.success(pagesData, "Pages data fetched successfully", 200);
  } catch (error) {
    console.error("Error fetching pages data:", error);
    response.error(error.message || "Internal Server Error");
  }
};

export const getPlansList = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const plans = await stripe.products.list({
      active: true,
      limit: 100,
      expand: ["data.default_price"],
    });
    const plansList = plans.data.map((plan) => ({
      id: plan.id,
      name: plan.name,
      active: plan.active,
      currency: plan.default_price?.currency,
      currency_symbol: plan.default_price?.currency === "eur" ? "€" : "$",
      amount: plan.default_price?.unit_amount / 100,
      interval: plan.default_price?.recurring?.interval,
      interval_count: plan.default_price?.recurring?.interval_count,
      priceId: plan.default_price?.id,
    }));
    response.success(plansList, "Plans retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};
