import { JWT_SECRET } from "../constants/environment.js";
import User from "../models/userModel.js";
import ApiResponse from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";

export const aiAccessMiddleware = async (req, res, next) => {
  const response = new ApiResponse(res);

  try {
    // Extract token
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return response.unauthorized("No token provided");
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    // Find user
    const user = await User.findById(decoded.id);
    if (!user) {
      return response.unauthorized("User not found");
    }

    // Check Premium OR Trial
    const now = new Date();
    const isTrialValid =
      user.isTrialActive && user.trialEndDate && user.trialEndDate > now;

    if (!(user.isPremiumAiActive || isTrialValid)) {
      return response.forbidden(
        "AI access is only available for premium or active trial users"
      );
    }

    // Attach user
    req.user = user;

    next();
  } catch (error) {
    console.error("AI access middleware error:", error);
    return response.error("Invalid or expired token");
  }
};
