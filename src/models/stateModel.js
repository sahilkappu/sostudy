import { Schema, model } from "mongoose";

const stateSchema = new Schema(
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
  },
  { timestamps: false }
);

const State = model("State", stateSchema);
export default State;
