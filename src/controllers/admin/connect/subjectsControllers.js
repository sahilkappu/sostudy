import { validateSchema } from "../../../helpers/validators.js";
import ConnectedSubject from "../../../models/connectedSubjectModal.js";
import ApiResponse from "../../../utils/ApiResponse.js";
import {
  connectedSubjectSchema,
  connectedSubjectSchemaUpdate,
} from "../../../utils/validationSchemas.js";

export const addConnectedSubject = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { subject, school, grades, states } = req.body;

    const validate = validateSchema(connectedSubjectSchema, {
      subject,
      school,
      grades,
      states,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const connectedSubject = await ConnectedSubject.create({
      subject,
      school,
      grades,
      states,
    });

    response.success(connectedSubject, "Subject created successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const getConnectedSubject = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const connectedSubject = await ConnectedSubject.findById(id)
      .populate("subject")
      .populate("school")
      .populate("grades")
      .populate("states");

    if (!connectedSubject) {
      return response.notFound("Subject not found");
    }

    response.success(connectedSubject, "Subject fetched successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const getAllConnectedSubjects = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const connectedSubjects = await ConnectedSubject.find()
      .populate("subject")
      .populate("school")
      .populate("grades")
      .populate("states");

    response.success(connectedSubjects, "Subjects fetched successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const updateConnectedSubject = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const { subject, school, grades, states } = req.body;

    const validate = validateSchema(connectedSubjectSchemaUpdate, {
      subject,
      school,
      grades,
      states,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const connectedSubject = await ConnectedSubject.findByIdAndUpdate(
      id,
      {
        subject,
        school,
        grades,
        states,
      },
      { new: true }
    );

    if (!connectedSubject) {
      return response.notFound("Subject not found");
    }

    response.success(connectedSubject, "Subject updated successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const deleteConnectedSubject = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const connectedSubject = await ConnectedSubject.findByIdAndDelete(id);

    if (!connectedSubject) {
      return response.notFound("Subject not found");
    }

    response.success({}, "Subject deleted successfully");
  } catch (error) {
    response.error(error.message);
  }
};
