import Joi from "joi";
import ApiResponse from "../utils/ApiResponse.js";
import { fileSizeSchema } from "../utils/validationSchemas.js";

function validateFiles(filesObject) {
  // Loop through each key in req.files
  for (const key in filesObject) {
    const files = filesObject[key];

    // If it's an array of files, loop through each file
    if (Array.isArray(files)) {
      for (const file of files) {
        const { error } = fileSizeSchema.validate(file);
        if (error) {
          throw new Error(
            `File ${file.originalname} exceeds the maximum size of 15MB.`
          );
        }
      }
    } else {
      // If it's a single file, validate directly
      const { error } = fileSizeSchema.validate(files);
      if (error) {
        throw new Error(
          `File ${files?.originalFilename} exceeds the maximum size of 15MB.`
        );
      }
    }
  }
}

export const fileValidator = (req, res, next) => {
  const response = new ApiResponse(res);
  try {
    // Assuming files are in req.files (e.g., with multer)
    if (req.files) {
      validateFiles(req.files);
    }
    next();
  } catch (error) {
    response.error(error?.message);
  }
};
