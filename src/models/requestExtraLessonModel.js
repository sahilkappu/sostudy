import mongoose from "mongoose";

const requestExtraLessonSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
    },
    duration: {
      type: Number,
      required: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Subject",
    },
    time: {
      type: String,
      validate: {
        validator: function (value) {
          // Add custom time validation logic if needed
          return /\d{2}:\d{2}/.test(value);
        },
        message: "Invalid time format. Please use HH:mm.",
      },
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      default: "pending",
      enum: {
        values: ["pending", "meeting-initiated", "completed", "cancelled"],
        message:
          "Valid value are pending, meeting-initiated, completed, cancelled",
      },
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    requestedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Teacher",
      required: true,
    },
  },
  { timestamps: true }
);

const RequestExtraLesson = mongoose.model(
  "RequestedFreeLesson",
  requestExtraLessonSchema
);

export default RequestExtraLesson;
