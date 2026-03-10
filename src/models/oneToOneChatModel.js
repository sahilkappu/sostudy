import mongoose from "mongoose";

const oneToOneChatSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
        required: true,
      },
    ], // Array of two user IDs
    createdAt: {
      type: Date,
      default: Date.now,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Teacher",
    },
    isBlocked: {
      type: Boolean,
      default: false, // Default is not blocked
    },
    blockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null, // Stores the ID of the user who blocked the chat
    },
    isReported: {
      type: Boolean,
      default: false, // Default is not blocked
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null, // Stores the ID of the user who blocked the chat
    },
  },
  { timestamps: true }
);

oneToOneChatSchema.index({ participants: 1 }, { unique: true });
const OneToOneChat = mongoose.model("OneToOneChat", oneToOneChatSchema);

export default OneToOneChat;
