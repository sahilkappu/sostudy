import { Schema, model } from "mongoose";

const schoolWorkSchema = new Schema(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "Student",
    },
    subject: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "Subject",
    },
    file: { type: String },
    dueDate: {
      type: Date,
    },
  },
  { timestamps: true }
);

const SchoolWork = model("SchoolWork", schoolWorkSchema);

export default SchoolWork;
