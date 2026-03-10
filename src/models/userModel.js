import { Schema, model } from "mongoose";
import jwt from "jsonwebtoken";
import validationMessages from "../config/validationMessages.config.js";
import { JWT_SECRET, JWT_SECRET_TEACHER } from "../constants/environment.js";

const userSchema = new Schema(
  {
    username: {
      type: String,
      required: [true, validationMessages.usernameRequired],
      unique: [true, validationMessages.usernameTaken],
      trim: true,
    },
    email: {
      type: String,
      required: [true, validationMessages.emailRequired],
      trim: true,
      lowercase: true,
      unique: [true, validationMessages.emailTaken],
    },
    password: {
      type: String,
    },
    role: {
      type: String,
      required: [true, validationMessages.roleRequired],
      enum: {
        values: ["teacher", "student"],
        message: "Valid value are teacher, student",
      },
    },
    phone: {
      type: String,
      sparse: true,
    },
    status: {
      type: String,
      enum: {
        values: ["draft", "active", "deleted", "deactivated"],
        message: "Valid value are draft, active, deleted, deactivated",
      },
      default: "active",
    },
    pushNotification: {
      type: Boolean,
      default: true,
    },
    pushNotificationMobile: {
      type: Boolean,
      default: true,
    },
    emailNotification: {
      type: Boolean,
      default: true,
    },
    activationDate: {
      type: Date,
      default: null,
    },
    trialStartDate: {
      type: Date,
      default: new Date(),
    },
    trialEndDate: {
      type: Date,
      default: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
    isTrialActive: {
      type: Boolean,
      default: true,
    },
    countryCode: {
      type: String,
      default: "+49",
    },
    referralSources: {
      type: [String],
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastOnline: {
      type: Date,
      default: null,
    },
    fcmToken: {
      type: String,
      sparse: true, // Allows for unique values but can be null
      default: null,
    },
    stripeCustomerId: {
      type: String,
      sparse: true,
    },
    isPremiumAiActive: {
      type: Boolean,
      default: false,
    },
    stripeCustomerId: {
      type: String,
      sparse: true,
    },
    paypal: {
      payerId: { type: String, default: null },
      email: { type: String, default: null },
      billingAgreementId: { type: String, default: null },
    },
    activeSubscriptionId: { type: String, default: null },
    paymentMethodId: { type: String, default: null },
    paymentMethodType: { type: String, default: null },
    isSubscriptionActive: { type: Boolean, default: false },
    isPaymentMethodSet: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Method to generate auth token
userSchema.methods.generateAuthToken = function () {
  const token = jwt.sign(
    {
      id: this._id,
      username: this.username,
      role: this.role,
      email: this.email,
    },
    JWT_SECRET // Make sure to set this environment variable
    // { expiresIn: "14d" } // Token expiration
  );
  return token;
};
userSchema.methods.generateTeacherAuthToken = function () {
  const token = jwt.sign(
    {
      id: this._id,
      role: this.role,
      email: this.email,
    },
    JWT_SECRET_TEACHER // Make sure to set this environment variable
    // { expiresIn: "14d" } // Token expiration
  );
  return token;
};

userSchema.methods.generateOtpToken = function () {
  const otpToken = jwt.sign(
    {
      id: this._id,
      username: this.username,
      email: this.email,
    },
    JWT_SECRET,
    { expiresIn: "15m" }
  );
  return otpToken;
};

userSchema.methods.generateResetPasswordToken = function () {
  const resetToken = jwt.sign(
    {
      id: this._id,
      username: this.username,
      email: this.email,
      resetPassword: true, // A custom claim indicating it's for password reset
    },
    JWT_SECRET,
    { expiresIn: "1h" } // Token expiration, typically 1 hour
  );
  return resetToken;
};

const User = model("User", userSchema);

export default User;
