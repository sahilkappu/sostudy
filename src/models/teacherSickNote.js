import mongoose from "mongoose";

const teacherSickNoteSchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // Assuming the teacher is stored in the 'User' collection
      required: true,
    },
    sickNote: {
      type: String, // URL or path to the uploaded sick note file
      required: function () {
        return this.sickStatus === true;
      },
    },
    startDate: {
      type: Date,
      default: null, // Start date of sick status
    },
    endDate: {
      type: Date,
      default: null, // End date of sick status (optional)
    },
    status: {
      type: String,
      enum: ["approved", "pending", "declined"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

const TeacherSickNote = mongoose.model(
  "TeacherSickNote",
  teacherSickNoteSchema
);

export default TeacherSickNote;
