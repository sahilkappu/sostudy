import mongoose from "mongoose";

const connectedSubjectSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Subject",
    },
    states: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "State",
      },
    ],
    grades: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Grade",
      },
    ],
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
    },
  },
  { timestamps: true }
);

const ConnectedSubject = mongoose.model(
  "ConnectedSubject",
  connectedSubjectSchema
);
export default ConnectedSubject;
