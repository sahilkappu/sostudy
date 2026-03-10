import { JWT_ADMIN_SECRET } from "../constants/environment.js";
import Admin from "../models/adminModel.js";
import ApiResponse from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";

export const adminAuthMiddleware = async (req, res, next) => {
  const response = new ApiResponse(res);
  try {
    if (!req.headers.authorization) {
      return response.unauthorized("Unauthorized access");
    }

    const token = req.headers.authorization.split("Bearer ")[1];
    if (!token) {
      return response.unauthorized("Unauthorized access");
    }

    // Verify token
    const tokenVal = jwt.verify(token, JWT_ADMIN_SECRET);
    if (!tokenVal) {
      return response.unauthorized("Unauthorized access");
    }
    const user = await Admin.findOne(
      {
        email: tokenVal.email,
        role: "admin",
        status: "active",
      },
      { password: 0 }
    );

    if (!user) {
      return response.unauthorized("Unauthorized access");
    }
    req.user = user;
    next();
  } catch (error) {
    if (error?.name === "TokenExpiredError") {
      return response.unauthorized("Unauthorized access");
    }
    if (error?.name === "JsonWebTokenError") {
      return response.forbidden("Invalid token");
    }
    return response.unauthorized("Unauthorized access");
  }
};
