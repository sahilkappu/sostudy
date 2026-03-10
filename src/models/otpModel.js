import { Schema, model } from "mongoose";

const otpSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
    },
    otp: {
      type: String,
      required: true,
    },
    purpose: {
      type: String,
      enum: ["signup", "forget-password"],
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => Date.now() + 60 * 60 * 1000,
      index: { expires: "1h" },
    },
  },
  { timestamps: true }
);

const OTP = model("OTP", otpSchema);

export default OTP;
