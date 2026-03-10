import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    status: {
      type: Boolean,
      default: true,
    },
    image: {
      type: String,
    },
    type: {
      type: String,
      enum: {
        values: ["primary", "secondary"],
        message: "Valid value are primary, secondary",
      },
    },
    index: { type: Number },
  },
  { timestamps: true }
);

const Subject = mongoose.model("Subject", subjectSchema);
export default Subject;
