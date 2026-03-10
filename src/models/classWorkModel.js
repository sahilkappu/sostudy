import { Schema, model } from "mongoose";

const classWorkSchema = new Schema(
  {
    title: {
      type: String,
      trim: true,
    },
    studentID: {
      type: Schema.Types.ObjectId,
      required: [true, "Please provide " + " student ID"],
      ref: "Student",
    },
    message: {
      type: String,
      trim: true,
    },
    subject: {
      type: Schema.Types.ObjectId,
      required: [true, "Please provide " + "subject ID"],
      ref: "Subject",
    },
    files: [{ type: String }],
    grade: {
      type: Schema.Types.ObjectId,
      required: [true, "Please provide " + " Grade ID"],
      ref: "Grade",
    },
    scoreGrade: { type: String, trim: true },
  },
  { timestamps: true }
);

const ClassWork = model("ClassWork", classWorkSchema);

export default ClassWork;
