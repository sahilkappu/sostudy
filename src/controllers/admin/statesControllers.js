import { validateSchema } from "../../helpers/validators.js";
import ApiResponse from "../../utils/ApiResponse.js";
import State from "../../models/stateModel.js"; // Adjust the path as needed
import joi from "joi";

// Create a new state
export const createState = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { name, status } = req.body;

    const schema = joi.object({
      name: joi.string().required(),
    });

    const validate = validateSchema(schema, { name });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const newState = new State({ name, status });
    await newState.save();

    response.success({ state: newState }, "State created successfully", 201);
  } catch (error) {
    if (error?.code === 11000) {
      return response.conflict("State name already exists");
    }

    response.error(error?.message);
  }
};

// Get all states
export const getAllStates = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const states = await State.find();

    response.success(states, "States retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

// // Get a single state by ID
export const getStateById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const state = await State.findById(id);

    if (!state) {
      return response.notFound("State not found");
    }

    response.success(state, "State retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

// // Update a state by ID
export const updateStateById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const { name, status } = req.body;

    const state = await State.findByIdAndUpdate(
      id,
      { name, status },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!state) {
      return response.notFound("State not found");
    }

    response.success(state, "State updated successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

// // Delete a state by ID
export const deleteStateById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const state = await State.findByIdAndDelete(id);

    if (!state) {
      return response.notFound("State not found");
    }

    response.success(null, "State deleted successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};
