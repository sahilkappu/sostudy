import { Schema, model } from "mongoose";

const chatSchema = new Schema({
  senderID: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: [true, "Please Provide" + " user"],
  },
  recipientID: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: [true, "Please Provide" + " user"],
  },
  text: { type: String },
  files: { type: [String] },
  lessonRequestID: {
    type: Schema.Types.ObjectId,
    ref: "RequestedFreeLesson",
  },
  isAbusive: { type: Boolean, default: false },
  originalText: { type: String },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  deletedBySender: {
    type: Boolean,
    default: false,
  },
  deletedByAdmin: {
    type: Boolean,
    default: false,
  },
  deletedByRecipient: {
    type: Boolean,
    default: false,
  },
  readByRecipient: {
    type: Boolean,
    default: false,
  },
  lastMessage: {
    type: Boolean,
    default: false,
  },
  type: {
    type: String,
  },
});

const Chat = model("Chat", chatSchema);

export default Chat;
