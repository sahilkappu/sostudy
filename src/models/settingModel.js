import { Schema, model } from "mongoose";

const settingsSchema = new Schema(
  {
    login_images: [
      {
        image: {
          type: String,
          required: true,
        },
      },
    ],
    privacy_policy: [
      {
        title: { type: String, required: true, trim: true },
        content: { type: String, required: true, trim: true },
      },
    ],
    privacy_policy_last_updated: {
      type: Date,
      default: Date.now,
    },

    data_protection: [
      {
        title: { type: String, required: true, trim: true },
        content: { type: String, required: true, trim: true },
      },
    ],
    data_protection_last_updated: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const Settings = model("Settings", settingsSchema);

export default Settings;
