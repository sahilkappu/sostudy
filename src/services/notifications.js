import { admin, db } from "../config/firebase.js";
import User from "../models/userModel.js";

export const sendPushNotification = async (
  userId,
  title,
  body,
  type,
  sender = {},
  payload = {}
) => {
  try {
    const notification = {
      userId,
      title,
      body,
      type,
      sender,

      isRead: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      payload,
    };

    const user = await User.findById(userId);

    if (!user?.pushNotification) {
      return;
    }
    const token = user?.fcmToken;
    if (token) {
      const message = {
        token,
        notification: {
          title,
          body,
        },
        data: {
          type,
          sender: JSON.stringify(sender),
          ...payload,
        },
      };
      await admin.messaging().send(message);
    }

    await db.collection("notifications").add(notification);
  } catch (error) {
    console.error("Error sending notification:", error);
  }
};
