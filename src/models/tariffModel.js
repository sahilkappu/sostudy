import { Schema, model } from "mongoose";

const tariffSchema = new Schema({
  userID: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: [true, "userID is required"],
  },
  subscription: {
    basicTarif: {
      status: { type: Boolean, default: false },
      aiFeatures: { type: Boolean, default: false },
    },
    tutoringTarif: {
      status: { type: Boolean, default: false },
      groupLessons: [
        {
          subject: String,
          completed: Number,
          total: Number,
        },
      ],
      learningAssistant: { type: Boolean, default: false },
    },
  },
});

const Tariff = model("Tariff", tariffSchema);

export default Tariff;
