import { parseForm } from "../helpers/formParser.js";
import ApiResponse from "../utils/ApiResponse.js";

export const fileParserMiddleware = async (req, res, next) => {
  const response = new ApiResponse(res);
  try {
    const { fields, files } = await parseForm(req);

    req.files = files;
    req.fields = fields;

    next();
  } catch (error) {
    response.badRequest(error.message);
  }
};
