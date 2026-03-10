import mongoose from "mongoose";

export const validateSchema = (schema, values) => {
  const { error, value } = schema.validate(values, { abortEarly: false });

  if (error) {
    // Combine all error messages into a single string
    const errorMessages = error.details.map((err) => {
      return { field: err?.path[0], message: err.message?.replace(/"/g, "") };
    });
    return { valid: false, errors: errorMessages };
  }

  return { valid: true, value };
};

export const isValidObjectId = (id) => {
  if (Array.isArray(id)) {
    // Check if every ID in the array is a valid ObjectId
    return id.every((item) => mongoose.Types.ObjectId.isValid(item));
  }
  // Check a single ID
  return mongoose.Types.ObjectId.isValid(id);
};
