import { Schema, model } from "mongoose";

const meetingSchema = new Schema(
  {
    teacherID: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "Teacher",
    },
    studentID: {
      type: Schema.Types.ObjectId,
      ref: "Student",
    },
    studentIDs: [
      {
        type: Schema.Types.ObjectId,
        ref: "Student",
      },
    ],
    groupID: {
      type: Schema.Types.ObjectId,
      ref: "Group",
    },
    type: {
      type: String,
      required: true,
      enum: {
        values: ["individual", "group"],
        message: "Valid value are individual or group",
      },
    },
    date: {
      type: Date,
    },
    meeting_time: {
      type: Date,
    },
    meetingInitiateTime: { type: Date, default: null },
    time: {
      type: String,
      validate: {
        validator: function (value) {
          // Add custom time validation logic if needed
          return /\d{2}:\d{2}/.test(value);
        },
        message: "Invalid time format. Please use HH:mm.",
      },
      required: [true, "Please provide" + "start time"],
    },
    duration: { type: Number },
    meeting_id: { type: Number },
    subject: {
      type: Schema.Types.ObjectId,
      ref: "Subject",
    },
    school: {
      type: Schema.Types.ObjectId,
      ref: "School",
    },
    grade: {
      type: Schema.Types.ObjectId,
      ref: "Grade",
    },
    ratings: [
      {
        student: {
          type: Schema.Types.ObjectId,
          ref: "Student",
          required: true,
        },
        rating: {
          type: Number,
          required: true,
          enum: [1, 2, 3, 4], // 1: very bad, 2: bad, 3: good, 4: very good
        },
        comment: {
          type: String,
          maxlength: 500, // Optional comment field for the rating
        },
        date: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

const Meeting = model("Meeting", meetingSchema);

export default Meeting;
