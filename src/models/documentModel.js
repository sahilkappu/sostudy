import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    documentUrl: { type: String, required: true }, // Link to the PDF file
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student" },
    date: { type: Date, default: new Date() },
    message: { type: String },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher" },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject" },
    status: {
      type: String,
      enum: ["pending", "answered", "completed"],
      default: "pending",
    },
    comments: [
      {
        message: { type: String },
        date: { type: Date, default: new Date() },
        docs: [{ type: String }],
        sendername: { type: String },
        senderprofile: { type: String },
      },
    ],
    viewdate: { type: Date, default: new Date() },
    isCompleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Document = mongoose.model("Document", documentSchema);

export default Document;
