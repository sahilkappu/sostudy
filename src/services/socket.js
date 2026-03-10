import { Server } from "socket.io";
import User from "../models/userModel.js";

export const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: "*", // allowlist your frontend URL(s)
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", async (socket) => {
    const userId = socket.handshake.auth.userId;
    if (!userId) return socket.disconnect(true);

    try {
      // Set user online
      await User.findByIdAndUpdate(userId, {
        isOnline: true,
      });

      // Set user offline on disconnect
      socket.on("disconnect", async () => {
        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          lastOnline: new Date(),
        });
      });
    } catch (err) {
      console.error("Socket error:", err);
      socket.disconnect(true);
    }
  });

  return io;
};
