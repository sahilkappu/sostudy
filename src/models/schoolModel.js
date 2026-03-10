import { Schema, model } from "mongoose";

const schoolSchema = new Schema(
  {
    name: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    status: {
      type: Boolean,
      default: true,
    },
    image: { type: String },
    image_active: { type: String },
  },
  { timestamps: true }
);

const School = model("School", schoolSchema);

export default School;
