import { validateSchema } from "../helpers/validators.js";
import ApiResponse from "../utils/ApiResponse.js";

export const validationMiddleware = (schema) => {
  return (req, res, next) => {
    const response = new ApiResponse(res);
    try {
      const { fields, files } = req;
      const body = { ...fields, ...files };
      const validate = validateSchema(schema, body);

      if (!validate?.valid) {
        return response.badRequest(validate.errors);
      }
      next();
    } catch (error) {
      console.log(error);

      response.error(error.message);
    }
  };
};
