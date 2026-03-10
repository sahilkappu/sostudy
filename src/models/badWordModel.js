import { Schema, model } from "mongoose";

const badWordSchema = new Schema(
  {
    name: {
      type: String,
      lowercase: true,
      required: true,
      unique: true,
      trim: true,
    },
    status: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const BadWord = model("BadWord", badWordSchema);
export default BadWord;
