import bcryptjs from "bcryptjs";
import Admin from "../../models/adminModel.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { validateSchema } from "../../helpers/validators.js";
import {
  adminLoginSchema,
  changePasswordSchema,
  resetPasswordSchema,
} from "../../utils/validationSchemas.js";
import jwt from "jsonwebtoken";
import joi from "joi";
import {
  ADMIN_RESET_PASSWORD_URL,
  JWT_ADMIN_SECRET,
} from "../../constants/environment.js";
import OTP from "../../models/otpModel.js";
import { generateOTP } from "../../helpers/index.js";
import {
  sendAdminPasswordResetLink,
  sendResetPasswordOTP,
} from "../../services/emailService.js";
const emailSchema = joi.object({
  email: joi.string().required(),
});

export const loginAdmin = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { email, password } = req.body;
    const validate = validateSchema(adminLoginSchema, { email, password });

    if (!validate.valid) {
      return response.error(400, validate.errors);
    }

    // Find the admin by email
    const admin = await Admin.findOne({ email, status: "active" });

    if (!admin) {
      return response.notFound("Provided credentials are incorrect");
    }

    // Compare the password
    const isPasswordValid = await bcryptjs.compare(password, admin.password);
    if (!isPasswordValid) {
      return response.notFound("Provided credentials are incorrect");
    }
    const newAdmin = {
      _id: admin._id,
      email: admin.email,
      first_name: admin.first_name,
      last_name: admin.last_name,
      image: admin.image,
      role: admin.role,
      status: admin.status,
    };
    // Generate a JWT token
    const token = await admin.generateAuthToken();

    response.success(
      {
        token,
        user: newAdmin,
      },
      "Login successful",
      200
    );
  } catch (error) {
    return response.error("An error occurred while logging in");
  }
};

/**************** Resend OTP *********************/
export const resendOtp = async (req, res) => {
  const response = new ApiResponse(res);
  const { email } = req.body;
  try {
    const forgetOTP = await generateOTP(email, "forget-password");
    if (!forgetOTP) {
      return response.error("Error generating OTP");
    }
    await sendResetPasswordOTP(email, email, forgetOTP);
    return response.success({}, "OTP sent successfully", 200);
  } catch (error) {
    return response.error("Error resending OTP");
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
    const user = await Admin.findOne({ email });
    if (!user) {
      return response.notFound("User not found");
    }

    const otp = await generateOTP(email, "forget-password");
    if (!otp) {
      return response.error("Error generating OTP");
    }

    const token = user.generateVerifyToken();

    const url = `${ADMIN_RESET_PASSWORD_URL}?token=${token}`;
    await sendAdminPasswordResetLink(email, url);

    return response.success(null, "Link sent successfully", 200);
  } catch (error) {
    console.log(error);

    response.error("Error Sending OTP");
  }
};

/****************** Reset Password ********************/
export const resetPassword = async (req, res) => {
  const response = new ApiResponse(res);
  const { email } = req?.user;
  try {
    console.log(email);
    console.log(req?.body);

    const { new_password, confirm_password } = req.body;
    const validate = validateSchema(resetPasswordSchema, {
      new_password,
      confirm_password,
    });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const hash_password = await bcryptjs.hash(new_password, 12);
    const user = await Admin.findOneAndUpdate(
      { email },
      { password: hash_password }
    );

    if (!user) {
      return response.notFound("User not found");
    }
    return response.success({}, "Password reset successfully", 200);
  } catch (error) {
    return response.error("Error resetting password");
  }
};

/********************* Change Password ************************/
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

    const user = await Admin.findOne({ email });
    if (!user) {
      return response.notFound("User not found");
    }

    const isMatch = await bcryptjs.compare(old_password, user?.password);

    if (!isMatch) {
      return response.badRequest("Old Password is wrong");
    }

    const hash_password = await bcryptjs.hash(new_password, 12);

    const updated = await Admin.findOneAndUpdate(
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
    response.error("Error in changing password");
  }
};
