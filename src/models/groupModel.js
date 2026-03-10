import { Schema, model } from "mongoose";

const groupSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, "Please provide" + " title"],
    },
    teacherId: {
      type: Schema.Types.ObjectId,
      ref: "Teacher",
    },
    memberCapacity: {
      type: Number,
      default: 5,
    },
    subject: {
      type: Schema.Types.ObjectId,
      required: [true, "Please provide" + "subject ID"],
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
    state: {
      type: Schema.Types.ObjectId,
      ref: "State",
    },
    weeklySessions: {
      type: Number,
      default: 1,
    },
    students: [
      {
        type: Schema.Types.ObjectId,
        ref: "Student",
      },
    ],
    availability: [
      {
        day: {
          type: Number,
          enum: {
            values: [1, 2, 3, 4, 5, 6, 7],
            message:
              "Valid values are 1(Sunday), 2(Monday), 3(Tuesday), 4(Wednesday), 5(Thursday), 6(Friday), 7(Saturday)",
          },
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
  },
  { timestamps: true }
);

const Group = model("Group", groupSchema);

export default Group;
