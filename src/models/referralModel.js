import { Schema, model } from "mongoose";

const referralSchema = new Schema(
  {
    referrerId: {
      type: Schema.Types.ObjectId,
      ref: "Student", // or 'User' based on your app structure
      required: true,
    },
    referrals: [
      {
        studentId: {
          type: Schema.Types.ObjectId,
          ref: "Student",
          required: true,
        },
        points: {
          type: Number,
          default: 0,
        },
        status: {
          type: String,
          enum: ["pending", "awarded"],
          default: "pending",
        },
      },
    ],
  },
  { timestamps: true }
);
const Referral = model("Referral", referralSchema);

export default Referral;
