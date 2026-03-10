import validationMessages from "../config/validationMessages.config.js";
import {
  generateOTP,
  generateReferralCode,
  generateUniqueReferralCode,
  generateUniqueUsername,
} from "../helpers/index.js";
import { validateSchema } from "../helpers/validators.js";
import OTP from "../models/otpModel.js";
import Student from "../models/studentModel.js";
import User from "../models/userModel.js";

import {
  sendRequestApproval,
  sendResetPasswordOTP,
  sendSignUpOTPEmail,
  sendWelcomeEmail,
} from "../services/emailService.js";

import ApiResponse from "../utils/ApiResponse.js";
import {
  otpSchema,
  referralSchema,
  upgradePremiumSchema,
  userLoginSchema,
  userRegisterSchema,
} from "../utils/validationSchemas.js";
import joi from "joi";
import bcrypt from "bcryptjs";
import { JWT_SECRET } from "../constants/environment.js";
import Teacher from "../models/teacherModel.js";
import Availability from "../models/availabilityModel.js";
import { aiApis } from "../services/aiApiService.js";
import Referral from "../models/referralModel.js";
import { Device } from "../models/deviceModel.js";

const emailSchema = joi.object({
  email: joi.string().required(),
});
const usernameSchema = joi.object({
  username: joi.string().required(),
});

/**************** Student Registration ****************/

export const register = async (req, res) => {
  const { body } = req;
  const response = new ApiResponse(res);

  try {
    const {
      state,
      school,
      grade,
      registerAs,
      studentFirstName,
      studentLastName,
      parentFirstName,
      parentLastName,
      phone,
      referral,
      username,
      email,
      role,
      password,
      countryCode,
      referralSources,
      isReferral,
      otp,
      subjects,
      deviceId,
    } = body;

    const required = {
      username,
      email,
      role,
      password,
      studentFirstName,
      studentLastName,
      parentFirstName,
      parentLastName,
      phone,
      state,
      school,
      grade,
      registerAs,
      countryCode,
      referralSources,
      referral,
      isReferral,
      otp,
      subjects,
      deviceId,
    };

    const validate = validateSchema(userRegisterSchema, required);
    if (!validate?.valid) {
      return response.badRequest(validate?.errors);
    }

    // Check if username is unique
    const isUsername = await User.findOne({ username });
    if (isUsername) {
      return response.conflict({ username: "Username already exists" });
    }

    // Check if email is unique
    const isEmail = await User.findOne({ email });
    if (isEmail) {
      return response.conflict({ email: "Email already exists" });
    }

    // Validate OTP
    const validateOTP = await OTP.findOne({
      email,
      otp,
      purpose: "signup",
      expiresAt: { $gt: new Date() },
    });

    if (!validateOTP) {
      return response.badRequest("Invalid or expired OTP", "otp");
    }

    let referrer = null;
    let skipReferralBenefits = false;

    if (isReferral) {
      // Find the referring student
      referrer = await Student.findOne({ referral });
      if (!referrer) {
        return response.badRequest("Invalid referral code");
      }

      // Check if this device has already used referral
      const deviceRecord = await Device.findOne({ deviceId });
      if (deviceRecord?.referralUsed) {
        skipReferralBenefits = true;
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      username,
      email,
      role,
      password: hashedPassword,
      countryCode,
      phone,
      referralSources,
      status: "active",
      trialStartDate: new Date(),
      trialEndDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      isTrialActive: true,
    });

    // Generate unique referral code for new student
    const referralCode = await generateUniqueReferralCode(6);

    let studentData = {
      userID: user._id,
      school,
      grade,
      registerAs,
      studentFirstName,
      studentLastName,
      state,
      referral: referralCode,
      aiSubjects: subjects,
      deviceId,
    };

    if (registerAs === "parent") {
      studentData = {
        ...studentData,
        parentFirstName,
        parentLastName,
      };
    }

    // Store referrer if applicable
    if (isReferral && referrer && !skipReferralBenefits) {
      studentData.referredByUser = referrer._id;
      studentData.referredBy = referrer.referral;
      if (referrer.premium === "approved") {
        studentData.freeBasicMonths = studentData.freeBasicMonths + 1; // Add one month for premium referrer
      } else {
        user.trialEndDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await user.save();
      }
    }

    const student = await Student.create(studentData);

    if (isReferral && referrer && !skipReferralBenefits) {
      // Save device usage
      let deviceRecord = await Device.findOne({ deviceId });
      if (!deviceRecord) {
        deviceRecord = new Device({
          deviceId,
          referralUsed: true,
        });
      } else {
        deviceRecord.referralUsed = true;
      }
      await deviceRecord.save();

      // Add new student to referrer's referrals array
      await Student.updateOne(
        { _id: referrer._id },
        {
          $inc: { referralPoints: referrer.premium === "approved" ? 0 : 20 },
          $push: {
            referrals: {
              student: student._id,
              isReferredByPremium: referrer.premium === "approved",
            },
          },
        }
      );
    }

    // Remove OTP
    await OTP.findOneAndDelete({
      email,
      otp,
      purpose: "signup",
    });

    const token = user.generateAuthToken();

    sendWelcomeEmail(email, username);

    const studentRec = await Student.findOne(
      { userID: user._id },
      {
        subjects: 0,
      }
    )
      .populate("userID", "-password")
      .populate("school")
      .populate("grade")
      .populate("state")
      .populate("aiSubjects")
      .populate("referredByUser", "studentFirstName studentLastName");

    const aiData = {
      uid: studentRec.userID?._id,
      name: studentRec.studentFirstName + " " + studentRec.studentLastName,
      email: studentRec.userID?.email,
      role: "student",
      schoolType: studentRec.school?.name,
      grade: studentRec.grade?.name,
      subjects: studentRec.aiSubjects?.map((sub) => sub.name),
      settings: {
        preferredDifficulty: "medium",
        flashcardsPerSession: 25,
        enableNotifications: true,
        language: "de",
      },
    };

    await aiApis._createUser(aiData);

    response.success(
      {
        token,
        data: studentRec,
        popup:
          isReferral && !skipReferralBenefits
            ? "Your trial time has been extended to 30 days!"
            : null,
      },
      "User registered successfully",
      201
    );
  } catch (error) {
    console.log(error);
    response.error(error?.message);
  }
};

/**************** Login *********************/
export const login = async (req, res) => {
  const response = new ApiResponse(res);
  const { body } = req;
  try {
    const { username, password } = body;
    const validate = validateSchema(userLoginSchema, { username, password });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const query = { $or: [{ username }, { email: username }], role: "student" };
    // Check if user exists
    const user = await User.findOne(query);

    if (!user) {
      return response.badRequest(validationMessages.inavlidCredentials);
    }

    // Check if password is correct
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return response.badRequest(validationMessages.inavlidCredentials);
    }

    const token = user.generateAuthToken();
    const student = await Student.findOne({ userID: user?._id })
      .populate("userID", "-password")
      .populate("school")
      .populate("grade")
      .populate("state")
      .populate("subjects");
    return response.success(
      {
        token,
        data: student,
        status: user.status,
      },
      "Login successful",
      200
    );
  } catch (error) {
    console.log(error);

    response.error(error?.message || "An error occurred while logging in");
  }
};

/**************** OTP Verification *********************/
export const verifyOtp = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { email } = req?.user;
    const { otp, purpose } = req.body;
    const validate = validateSchema(otpSchema, { otp, purpose });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const otpRecord = await OTP.findOne({
      email,
      otp,
      purpose,
      expiresAt: { $gt: new Date() },
    });

    if (!otpRecord) {
      return response.badRequest("Invalid or expired OTP.");
    }
    await OTP.findOneAndDelete({
      email,
      otp,
      purpose,
    });

    const user = await User.findOne({ email });
    if (purpose === "forget-password") {
      const token = user.generateResetPasswordToken();
      return response.success(
        { forgetPasswordToken: token },
        "OTP verified successfully",
        200
      );
    }

    return response.success({}, "OTP verified successfully", 200);
  } catch (error) {
    return response.error("Error verifying OTP");
  }
};

/**************** Resend OTP *********************/
export const resendOtp = async (req, res) => {
  const response = new ApiResponse(res);
  const { purpose } = req.body;
  try {
    const { email, username } = req?.user;
    if (purpose === "signup") {
      const otp = await generateOTP(email, "signup");
      if (!otp) {
        return response.error("Error generating OTP");
      }
      await sendSignUpOTPEmail(email, username, otp);
    }

    if (purpose === "forget-password") {
      const forgetOTP = await generateOTP(email, "forget-password");
      if (!forgetOTP) {
        return response.error("Error generating OTP");
      }
      await sendResetPasswordOTP(email, username, forgetOTP);
    }

    return response.success({}, "OTP sent successfully", 200);
  } catch (error) {
    console.log(error);

    if (error?.name === "JsonWebTokenError") {
      return response.forbidden("Invalid token");
    }
    return response.error("Error resending OTP");
  }
};

/**************** SendRegisterOTP Validation ****************************/
export const sendRegisterOTP = async (req, res) => {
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
    const otp = await generateOTP(email, "signup");
    if (!otp) {
      return response.error("Error generating OTP");
    }
    await sendSignUpOTPEmail(email, email, otp);
    return response.success({}, "Verification OTP is sent to email", 200);
  } catch (error) {
    response.error("Error sending OTP to email");
  }
};

/***************** Verify Referral Code *******************************/
export const verifyReferralCode = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { referral } = req.body;
    const validate = validateSchema(referralSchema, { referral });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const student = await Student.findOne({ referral });
    if (!student) {
      return response.badRequest("Invalid referral code");
    }
    return response.success({}, "Referral code is valid", 200);
  } catch (error) {
    response.error("Error verifying referral code");
  }
};

export const teacherSignup = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const {
      firstname,
      lastname,
      email,
      countryCode,
      phone,
      street,
      city,
      address,
      zipCode,
      state,
      gender,
      subjects,
    } = req.body;

    const files = req.files;
    const qualifications = files?.qualifications;
    const resume = files?.resume;
    const username = await generateUniqueUsername(firstname, lastname);

    const user = await User.create({
      username,
      email,
      countryCode,
      phone,
      role: "teacher",
    });

    const teacher = await Teacher.create({
      userID: user._id,
      firstName: firstname,
      lastName: lastname,
      subjects,
      qualifications,
      resume,
      street,
      address,
      city,
      state,
      zipCode,
      gender,
    });
    if (teacher) {
      sendRequestApproval(email);
    }
    response.success(teacher, "Application submitted successfully", 201);
  } catch (error) {
    console.log(error);

    response.error(error?.message || "An error occurred while signing up");
  }
};

// ################ Upgrade Premium #################

export const upgradePremium = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { _id } = req.user;
    const { subjects } = req.body;

    const tariff = subjects?.map((subject) => {
      return {
        subject: subject,
        groupLessons: { total: 0, completed: 0 },
        individualLessons: { total: 0, completed: 0 },
      };
    });

    const validate = validateSchema(upgradePremiumSchema, { subjects });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const student = await Student.findOne({ userID: _id });
    if (!student) {
      return response.notFound("Student not found");
    }

    if (student.premium === "pending") {
      return response.conflict("Request Already Submitted");
    }

    if (student.premium === "approved") {
      return response.conflict("You are already a premium user");
    }

    if (student.premium === "rejected") {
      return response.conflict("Upgrade request is rejected");
    }

    await Student.updateOne(
      {
        userID: _id,
      },
      {
        premium: "pending",
        subjects,
        tariff,
      }
    );
    response.success(null, "Requested Successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

/**************** Teacher Login *********************/
export const teacherLogin = async (req, res) => {
  const response = new ApiResponse(res);
  const { body } = req;
  try {
    const { username, password } = body;
    const validate = validateSchema(userLoginSchema, { username, password });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const query = { $or: [{ username }, { email: username }], role: "teacher" };
    // Check if user exists
    const user = await User.findOne(query);

    if (!user) {
      return response.badRequest(validationMessages.inavlidCredentials);
    }
    if (!user?.password) {
      return response.badRequest(validationMessages.inavlidCredentials);
    }

    // Check if password is correct
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return response.badRequest(validationMessages.inavlidCredentials);
    }

    const token = user.generateTeacherAuthToken();
    const teacher = await Teacher.findOne({ userID: user?._id })
      .populate("userID", "-password")
      .populate("state")
      .populate("subjects");
    return response.success(
      {
        token,
        data: teacher,
        status: user.status,
      },
      "Login successful",
      200
    );
  } catch (error) {
    response.error(error?.message);
  }
};
