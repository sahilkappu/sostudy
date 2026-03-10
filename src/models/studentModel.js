import { Schema, model } from "mongoose";
import validationMessages from "../config/validationMessages.config.js";

const studentSchema = new Schema(
  {
    userID: {
      type: Schema.Types.ObjectId,
      required: [true, validationMessages.provide + "user's ID"],
      ref: "User",
    },
    subjects: {
      type: [Schema.Types.ObjectId],
      ref: "Subject",
    },
    school: {
      type: Schema.Types.ObjectId,
      required: [true, validationMessages.provide + "school ID"],
      ref: "School",
    },
    grade: {
      type: Schema.Types.ObjectId,
      required: [true, validationMessages.provide + "grade ID"],
      ref: "Grade",
    },
    registerAs: {
      type: String,
      enum: {
        values: ["parent", "self"],
        message: "Valid values are parent, self",
      },
    },
    profileImage: {
      type: String,
    },
    studentFirstName: {
      type: String,
      required: [true, validationMessages.provide + "student's first name"],
      trim: true,
    },
    studentLastName: {
      type: String,
      required: [true, validationMessages.provide + "student's last name"],
      trim: true,
    },
    parentFirstName: {
      type: String,
      trim: true,
    },
    parentLastName: {
      type: String,
      trim: true,
    },
    premiumAi: {
      type: String,
      enum: ["not-applied", "active", "inactive"],
      default: "not-applied",
    },
    premium: {
      type: String,
      enum: ["not-applied", "pending", "approved", "rejected"],
      default: "not-applied",
    },
    premiumStartDate: {
      type: Date,
      default: null,
    },
    aiSubjects: {
      type: [Schema.Types.ObjectId],
      ref: "Subject",
    },
    freeBasicMonths: { type: Number, default: 0 },
    address: { type: String },
    referral: { type: String, unique: true },
    street: { type: String },
    zipCode: { type: String },
    city: { type: String },
    state: {
      type: Schema.Types.ObjectId,
      ref: "State",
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
    updateAvailability: { type: Boolean, default: false },
    tariff: [
      {
        subject: {
          type: Schema.Types.ObjectId,
          ref: "Subject",
        },
        groupLessons: {
          total: {
            type: Number,
            default: 0,
          },
          completed: {
            type: Number,
            default: 0,
          },
        },
        individualLessons: {
          total: {
            type: Number,
            default: 0,
          },
          completed: {
            type: Number,
            default: 0,
          },
        },
      },
    ],
    assigned_teachers: [
      {
        subject: {
          type: Schema.Types.ObjectId,
          ref: "Subject",
        },
        teacher: {
          type: Schema.Types.ObjectId,
          ref: "Teacher",
        },
      },
    ],
    referralPoints: {
      type: Number,
      default: 0,
    },
    freeLessons: {
      total: {
        type: Number,
        default: 0,
      },
      completed: {
        type: Number,
        default: 0,
      },
    },
    lastUpdatedSchool: {
      type: Date,
      default: Date.now,
    },
    lastUpdatedSubjects: {
      type: Date,
      default: Date.now,
    },
    referredBy: {
      type: String,
      default: null,
    },
    referredByUser: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      default: null,
    },
    referrals: [
      {
        student: {
          type: Schema.Types.ObjectId,
          ref: "Student",
        },
        isReferredByPremium: {
          type: Boolean,
          default: false,
        },
        isRewarded: {
          type: Boolean,
          default: false,
        },
      },
    ],
    deviceId: { type: String },
    freeBasicStartDate: {
      type: Date,
    },
  },
  { timestamps: true }
);

const Student = model("Student", studentSchema);

export default Student;
