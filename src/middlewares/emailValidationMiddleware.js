import User from "../models/userModel.js";
import ApiResponse from "../utils/ApiResponse.js";

export const emailValidationMiddleware = async (req, res, next) => {
  const response = new ApiResponse(res);
  try {
    const { email } = req?.fields;
    const resp = await User.findOne({ email });
    if (resp) {
      return response.conflict("Email Already Exist");
    }
    next();
  } catch (error) {
    response.error(error?.message);
  }
};
