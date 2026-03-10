import { validateSchema } from "../helpers/validators.js";
import User from "../models/userModel.js";
import ApiResponse from "../utils/ApiResponse.js";
import Joi from "joi";
import {
  changePasswordSchema,
  resetPasswordSchema,
} from "../utils/validationSchemas.js";
import OTP from "../models/otpModel.js";
import bcrypt from "bcryptjs";
import { generateOTP } from "../helpers/index.js";
import { sendResetPasswordOTP } from "../services/emailService.js";

const statusSchema = Joi.object({
  email_notification: Joi.boolean().required(),
  push_notification: Joi.boolean().required(),
});

const emailSchema = Joi.object({
  email: Joi.string().required(),
});
const usernameSchema = Joi.object({
  username: Joi.string().required(),
});

/**************** Notifications *********************/
export const notifications = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { email_notification, push_notification, source } = req.body;
    const userId = req.user?._id;

    const validate = validateSchema(statusSchema, {
      email_notification,
      push_notification,
    });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    let data = {
      emailNotification: email_notification,
      pushNotification: push_notification,
    };
    if (source === "mobile") {
      data = {
        emailNotification: email_notification,
        pushNotificationMobile: push_notification,
      };
    }
    const user = await User.findOneAndUpdate({ _id: userId }, data, {
      new: true,
    });

    response.success(
      {
        email_notification: user.emailNotificationStatus,
        push_notification: user.pushNotification,
        push_notification_mobile: user.pushNotificationMobile,
      },
      `Notification Updated successfully`
    );
  } catch (error) {
    response.error(error?.message);
  }
};

/**************** Forget Password *********************/
export const forgetPassword = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { email } = req.body;
    const validate = validateSchema(emailSchema, { email });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const user = await User.findOne({ email });
    if (!user) {
      return response.notFound("User not found");
    }

    const otp = await generateOTP(email, "forget-password");
    if (!otp) {
      return response.error("Error generating OTP");
    }

    const token = user.generateAuthToken();

    await sendResetPasswordOTP(email, user.username, otp);

    return response.success({ token }, "OTP sent successfully", 200);
  } catch (error) {
    console.log(error);

    return response.error("Error in forget password");
  }
};

/**************** Reset Password ********************/
export const resetPassword = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { email } = req.user;

    const { new_password, confirm_password } = req.body;

    const validate = validateSchema(resetPasswordSchema, {
      new_password,
      confirm_password,
    });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    // check if OTP exists
    const otp = await OTP.findOne({
      email,
      purpose: "forget-password",
    });
    if (otp?._id) {
      return response.badRequest("OTP not verified");
    }

    const hash_password = await bcrypt.hash(new_password, 10);
    const user = await User.findOneAndUpdate(
      { email },
      { password: hash_password }
    );

    if (!user) {
      return response.notFound("User not found");
    }
    return response.success({}, "Password reset successfully", 200);
  } catch (error) {
    if (error?.name === "JsonWebTokenError") {
      return response.forbidden("Invalid token");
    }
    return response.error("Error resetting password");
  }
};

/**************** Change Password ************************/
export const changePassword = async (req, res) => {
  const response = new ApiResponse(res);
  const { email } = req.user;
  try {
    const { old_password, new_password, confirm_password } = req.body;
    const validate = validateSchema(changePasswordSchema, {
      old_password,
      new_password,
      confirm_password,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const user = await User.findOne({ email });
    if (!user) {
      return response.notFound("User not found");
    }

    const isMatch = await bcrypt.compare(old_password, user?.password);

    if (!isMatch) {
      return response.badRequest("Old Password is wrong");
    }

    const hash_password = await bcrypt.hash(new_password, 10);

    const updated = await User.findOneAndUpdate(
      { email },
      {
        password: hash_password,
      }
    );

    if (!updated) {
      return response.notFound("Error in Changing Password");
    }

    response.success({}, "Password Changed Successfully");
  } catch (error) {
    console.log(error);

    response.error(error?.message);
  }
};

/**************** Email Validation ****************************/
export const validateEmail = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { email } = req.body;
    const validate = validateSchema(emailSchema, { email });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const user = await User.findOne({ email });
    if (user) {
      return response.conflict("Email already exists");
    }

    return response.success(
      {
        isValid: true,
      },
      "Email is valid",
      200
    );
  } catch (error) {
    response.error("Error validating email");
  }
};

/**************** Username Validation ****************************/
export const validateUsername = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { username } = req.body;
    const validate = validateSchema(usernameSchema, { username });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const user = await User.findOne({ username });
    if (user) {
      return response.conflict("Username already exists");
    }

    return response.success({ isValid: true }, "Username is valid", 200);
  } catch (error) {
    response.error("Error validating username");
  }
};

export const getUsers = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const users = await User.find({}, { password: 0 });
    return response.success(users, "Users fetched successfully");
  } catch (error) {
    response.error("Error fetching users");
  }
};

export const updateFcmToken = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { fcmToken } = req.body;
    const userId = req.user?.id;

    if (!fcmToken) {
      return response.badRequest("FCM Token is required");
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { fcmToken },
      { new: true }
    );

    if (!user) {
      return response.notFound("User not found");
    }

    return response.success(
      { fcmToken: user?.fcmToken },
      "FCM Token updated successfully"
    );
  } catch (error) {
    console.error(error);
    return response.error("Error updating FCM Token");
  }
};
