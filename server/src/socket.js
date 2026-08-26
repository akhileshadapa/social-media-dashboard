import jwt from "jsonwebtoken";
import Message from "./models/Message.js";

export function registerSocket(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication required"));
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", socket => {
    socket.join(`user:${socket.user.id}`);

    socket.on("joinConversation", conversationId => {
      socket.join(`conversation:${conversationId}`);
    });

    socket.on("sendMessage", async ({ conversationId, receiverId, text }) => {
      if (!text?.trim() || !receiverId) return;

      const message = await Message.create({
        conversationId,
        sender: socket.user.id,
        receiver: receiverId,
        text: text.trim()
      });

      io.to(`conversation:${conversationId}`).emit("message", message);
      io.to(`user:${receiverId}`).emit("notification", {
        type: "message",
        message: `${socket.user.name || "Someone"} sent you a message`
      });
    });
  });
}
