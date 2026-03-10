import mongoose, { Schema } from "mongoose";

const gradeSchema = new Schema(
  {
    name: {
      type: String,
      trim: true,
      unique: true,
    },
    status: {
      type: Boolean,
      default: true,
    },
    schools: {
      type: [Schema.Types.ObjectId],
      required: [true, "Please provide school ID"],
      ref: "School",
    },
  },
  { timestamps: false }
);

const Grade = mongoose.model("Grade", gradeSchema);

export default Grade;
