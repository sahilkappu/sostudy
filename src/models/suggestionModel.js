import { Schema, model } from "mongoose";

const suggestionSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Please provide " + "name"],
    },
    email: {
      type: String,
      required: [true, "Please provide " + "email"],
    },
    mobile: {
      type: String,
      required: [true, "Please provide " + "mobile"],
    },
    suggestionType: {
      type: String,
      required: [true, "Please provide " + "suggestion type"],
      enum: {
        values: ["positive", "negative"],
        message: "Valid value are positive, negative",
      },
    },
    suggestion: {
      type: String,
      required: [true, "Please provide " + "suggestion content"],
    },
  },
  { timestamps: true }
);

const Suggestion = model("Suggestion", suggestionSchema);

export default Suggestion;
