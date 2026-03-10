import mongoose from "mongoose";

const deviceSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: true,
    unique: true,
  },
  referralUsed: {
    type: Boolean,
    default: false,
  },
});

export const Device = mongoose.model("Device", deviceSchema);
