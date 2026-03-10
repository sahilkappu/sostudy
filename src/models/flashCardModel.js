import mongoose, { Schema } from "mongoose";

const flashCardSchema = new Schema(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: "Student",
    },
    setType: {
      type: String,
      required: true,
      enum: ["repeat", "manual"],
      default: "repeat",
    },
    setName: {
      type: String,
    },
    setId: {
      type: String,
      required: true,
      unique: true,
    },
    flashcards: [
      {
        id: {
          type: Number,
        },
        question: {
          type: String,
          required: true,
        },
        answer: {
          type: String,
          required: true,
        },
        type: {
          type: String,
        },
      },
    ],
    category: {
      type: String,
    },
    topic: {
      type: String,
    },
    subtopic: {
      type: String,
    },
    difficulty: {
      type: String,
    },
    totalCards: {
      type: Number,
    },
    school: {
      type: Schema.Types.ObjectId,
      ref: "School",
    },
    state: {
      type: Schema.Types.ObjectId,
      ref: "State",
    },
    subject: {
      type: Schema.Types.ObjectId,
      ref: "Subject",
    },
    grade: {
      type: Schema.Types.ObjectId,
      ref: "Grade",
    },
    totalCorrect: {
      type: Number,
      default: 0,
    },
    totalIncorrect: {
      type: Number,
      default: 0,
    },
    sessionId: {
      type: String,
    },
  },
  { timestamps: true }
);

const FlashCard = mongoose.model("FlashCard", flashCardSchema);

export default FlashCard;
