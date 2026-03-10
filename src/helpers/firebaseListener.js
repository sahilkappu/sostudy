import { db } from "../config/firebase.js";
import User from "../models/userModel.js";

function listenToUserStatusChanges() {
  db.collection("status").onSnapshot(
    (snapshot) => {
      snapshot.docChanges().forEach(async (change) => {
        if (change.type === "modified") {
          const uid = change.doc.id;
          if (!uid) {
            return;
          }

          const { status } = change.doc.data();

          try {
            await User.findOneAndUpdate(
              { _id: uid },
              {
                isOnline: status === "online" ? true : false,
                lastOnline: status === "online" ? null : new Date(),
              },
              { new: true }
            );
          } catch (err) {
            console.error(`❌ Error updating user ${uid}:`, err);
          }
        }
      });
    },
    (err) => {
      // console.error("❌ Firestore listener failed:", err);
    }
  );
}

export default listenToUserStatusChanges;
