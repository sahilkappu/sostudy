import { Schema, model } from "mongoose";

const teacherSchema = new Schema(
  {
    userID: {
      type: Schema.Types.ObjectId,
      required: [true, "Please Provide" + "user's ID"],
      ref: "User",
    },
    firstName: {
      type: String,
      required: [true, "Please Provide" + " first name"],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, "Please Provide" + " last name"],
      trim: true,
    },
    profileImage: {
      type: String,
      default: null,
    },
    oneTimePassword: {
      type: String,
    },
    address: { type: String },
    zipCode: { type: String },
    city: { type: String },
    state: {
      type: Schema.Types.ObjectId,
      ref: "State",
    },
    gender: {
      type: String,
      enum: {
        values: ["male", "female", "other"],
        message: "Valid value are male, female, other",
      },
    },
    dob: { type: Date },
    subjects: {
      type: [
        {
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
        },
      ],
    },
    availability: [
      {
        day: {
          type: Number,
        },
        available: { type: Boolean, default: false },
        from: {
          type: String,
        },
        to: {
          type: String,
        },
      },
    ],
    qualifications: [
      {
        url: String,
        name: String,
      },
    ],
    approved: {
      type: Boolean,
      default: false,
    },
    assigned_students: [
      {
        subject: {
          type: Schema.Types.ObjectId,
          ref: "Subject",
        },
        students: [
          {
            type: Schema.Types.ObjectId,
            ref: "Student",
          },
        ],
        school: {
          type: Schema.Types.ObjectId,
          ref: "School",
        },
        grade: {
          type: Schema.Types.ObjectId,
          ref: "Grade",
        },
        state: {
          type: Schema.Types.ObjectId,
          ref: "State",
        },
      },
    ],
    resume: [
      {
        url: String,
        name: String,
      },
    ],
    tariff: {
      total: {
        type: Number,
        default: 0,
      },
      remaining: {
        type: Number,
        default: 0,
      },
      completed: {
        type: Number,
        default: 0,
      },
    },
  },
  { timestamps: true }
);

const Teacher = model("Teacher", teacherSchema);
export default Teacher;
