import { Schema } from "mongoose";

const pointSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      required: [true, "Please Provide" + "location type (Point)"],
      default: "Point",
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: [
        true,
        "Please Provide" + "location coordinates [longitude, latitude]",
      ],
    },
  },
  { _id: false }
);

export default pointSchema;
