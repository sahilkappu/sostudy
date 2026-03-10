import { JWT_SECRET, JWT_SECRET_TEACHER } from "../constants/environment.js";
import User from "../models/userModel.js";
import ApiResponse from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";

export const authMiddleware = async (req, res, next) => {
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
    const tokenVal = jwt.verify(token, JWT_SECRET);

    if (!tokenVal) {
      return response.unauthorized("Unauthorized access");
    }

    const user = await User.findOne(
      { _id: tokenVal?.id, username: tokenVal.username, email: tokenVal.email },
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
      return response.unauthorized("Unauthorized access");
    }

    response.error("An unknown error occured");
  }
};

export const teacherAuthMiddleware = async (req, res, next) => {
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
    const tokenVal = jwt.verify(token, JWT_SECRET_TEACHER);

    if (!tokenVal) {
      return response.unauthorized("Unauthorized access");
    }

    const user = await User.findOne(
      { _id: tokenVal?.id, email: tokenVal.email },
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
      return response.unauthorized("Unauthorized access");
    }

    response.error("An unknown error occured");
  }
};
