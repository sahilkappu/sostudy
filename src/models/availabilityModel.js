import { Schema, model } from "mongoose";

const availabilitySchema = new Schema(
  {
    studentID: {
      type: Schema.Types.ObjectId,
      required: [true, "Please provide student"],
      ref: "Student",
      unique: true, // Ensures only one record per student
    },
    availability: [
      {
        day: {
          type: Number,
        },
        available: { type: Boolean, default: false },
        from: {
          type: String,
          validate: {
            validator: function (value) {
              return value ? /\d{2}:\d{2}/.test(value) : true;
            },
            message: "Invalid time format. Please use HH:mm.",
          },
        },
        to: {
          type: String,
          validate: {
            validator: function (value) {
              return value ? /\d{2}:\d{2}/.test(value) : true;
            },
            message: "Invalid time format. Please use HH:mm.",
          },
        },
      },
    ],
  },
  { timestamps: true }
);

const Availability = model("Availability", availabilitySchema);

export default Availability;
