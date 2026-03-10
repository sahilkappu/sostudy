import mongoose from "mongoose";

const todoSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
    },
    type: {
      type: String,
      enum: ["classwork", "learning-goal"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },
    category_and_topics: {
      type: [
        {
          category: {
            type: String,
            required: true,
          },
          topics: [
            {
              type: String,
              required: true,
            },
          ],
        },
      ],
      required: true,
    },
    due_date: {
      type: Date,
      default: null,
    },
    description: {
      type: String,
    },
    note: {
      type: String,
      required: true,
    },
    grade: {
      type: Number,
      default: 0,
    },
    completed_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Todo = mongoose.model("Todo", todoSchema);

export default Todo;
