import { validateSchema } from "../../helpers/validators.js";
import ApiResponse from "../../utils/ApiResponse.js";
import joi from "joi";
import BadWord from "../../models/badWordModel.js";

// Create a new badword
export const createBadWord = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { names } = req.body;

    const schema = joi.object({
      names: joi.array().items(joi.string().trim()).min(1).required(),
    });

    const validate = validateSchema(schema, { names });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const badWords = names.map((name) => ({ name }));

    const newBadwords = await BadWord.insertMany(badWords);
    response.success(newBadwords, "BadWords created successfully", 201);
  } catch (error) {
    if (error?.code === 11000) {
      return response.conflict("Badword already exists");
    }

    response.error(error.message, 500);
  }
};

// Get all badwords
export const getAllBadwords = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const badwords = await BadWord.find();

    response.success(badwords, "Bad Words retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

// // Get a single badword by ID
export const getBadWordbyId = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const badword = await BadWord.findById(id);

    if (!badword) {
      return response.notFound("Badword not found");
    }

    response.success(badword, "Bad Word retrieved successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

// // Update a badword by ID
export const updateBadwordById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const { name, status } = req.body;

    const badword = await BadWord.findByIdAndUpdate(
      id,
      { name, status },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!badword) {
      return response.notFound("Badword not found");
    }

    response.success(badword, "Bad Word updated successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};

// // Delete a badword by ID
export const deleteBadwordById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const badword = await BadWord.findByIdAndDelete(id);

    if (!badword) {
      return response.notFound("Badword not found");
    }

    response.success(null, "Bad word deleted successfully", 200);
  } catch (error) {
    response.error(error.message);
  }
};
