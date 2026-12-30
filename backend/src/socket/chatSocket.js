import { Room } from "../models/Room.js";
import { Message } from "../models/Message.js";
import { User } from "../models/User.js";
import { verifyAuthToken } from "../middleware/auth.js";
import { presenceStore } from "../services/presenceStore.js";
import {
  isValidObjectId,
  validateEditedContent,
  validateMessagePayload,
} from "../utils/validators.js";

function broadcastOnlineUsers(io, roomId) {
  if (!roomId) return;
  const users = presenceStore.getRoomUsers(roomId);
  io.to(roomId).emit("onlineUsers", { roomId, users });
}

export function registerChatSocket(io) {
  // Authenticate socket handshake using JWT (works for both registered and guest sessions)
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error("Authentication token required."));
      }

      const payload = verifyAuthToken(token);
      const user = await User.findById(payload.sub);
      if (!user) {
        return next(new Error("User session not found."));
      }

      socket.data.user = user.toJSON();
      return next();
    } catch {
      return next(new Error("Invalid authentication token."));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user;
    presenceStore.registerSocket(socket.id, user);

    /**
     * Event: joinRoom
     */
    socket.on("joinRoom", async ({ roomId } = {}, ack) => {
      try {
        if (!isValidObjectId(roomId)) {
          return ack?.({ ok: false, error: "Invalid room ID." });
        }

        const room = await Room.findById(roomId);
        if (!room) {
          return ack?.({ ok: false, error: "Room not found." });
        }

        if (
          room.type === "direct" &&
          !room.participants.some((id) => id.toString() === user.id)
        ) {
          return ack?.({ ok: false, error: "Unauthorized direct room." });
        }

        const { previousRoomId } = presenceStore.joinRoom(socket.id, roomId);
        if (previousRoomId && previousRoomId !== roomId) {
          socket.leave(previousRoomId);
          socket.to(previousRoomId).emit("typing", {
            roomId: previousRoomId,
            userId: user.id,
            username: user.username,
            isTyping: false,
          });
          broadcastOnlineUsers(io, previousRoomId);
        }

        socket.join(roomId);
        broadcastOnlineUsers(io, roomId);

        const recentDocs = await Message.find({ room: room._id })
          .sort({ createdAt: -1 })
          .limit(51);

        const hasMore = recentDocs.length > 50;
        const messages = (hasMore ? recentDocs.slice(0, 50) : recentDocs)
          .reverse()
          .map((doc) => doc.toJSON());

        return ack?.({
          ok: true,
          roomId,
          messages,
          hasMore,
          onlineUsers: presenceStore.getRoomUsers(roomId),
        });
      } catch (err) {
        console.error("[socket] joinRoom error:", err);
        return ack?.({ ok: false, error: "Failed to join room." });
      }
    });

    /**
     * Event: chatMessage
     * Supports text messages, image messages, and captioned images.
     */
    socket.on("chatMessage", async ({ roomId, content, imageUrl } = {}, ack) => {
      try {
        if (!isValidObjectId(roomId)) {
          return ack?.({ ok: false, error: "Invalid room ID." });
        }

        const payloadCheck = validateMessagePayload(content, imageUrl);
        if (!payloadCheck.ok) {
          return ack?.({ ok: false, error: payloadCheck.error });
        }

        const room = await Room.findById(roomId);
        if (!room) {
          return ack?.({ ok: false, error: "Room not found." });
        }

        let recipient = null;
        if (room.type === "direct") {
          const isParticipant = room.participants.some(
            (id) => id.toString() === user.id
          );
          if (!isParticipant) {
            return ack?.({ ok: false, error: "Unauthorized direct room." });
          }
          recipient =
            room.participants.find((id) => id.toString() !== user.id) || null;
        }

        const message = await Message.create({
          room: room._id,
          sender: user.id,
          senderUsername: user.username,
          senderAvatarColor: user.avatarColor,
          recipient,
          content: payloadCheck.value.content,
          imageUrl: payloadCheck.value.imageUrl,
          type: payloadCheck.value.type,
        });

        await Room.findByIdAndUpdate(room._id, { lastMessageAt: message.createdAt });

        const serialized = message.toJSON();
        io.to(roomId).emit("chatMessage", serialized);

        socket.to(roomId).emit("typing", {
          roomId,
          userId: user.id,
          username: user.username,
          isTyping: false,
        });

        return ack?.({ ok: true, message: serialized });
      } catch (err) {
        console.error("[socket] chatMessage error:", err);
        return ack?.({ ok: false, error: "Failed to send message." });
      }
    });

    /**
     * Event: editMessage
     * Allows a user to edit their own message in real time and broadcasts `messageEdited`.
     */
    socket.on("editMessage", async ({ roomId, messageId, content } = {}, ack) => {
      try {
        if (!isValidObjectId(roomId) || !isValidObjectId(messageId)) {
          return ack?.({ ok: false, error: "Invalid room or message ID." });
        }

        const message = await Message.findOne({ _id: messageId, room: roomId });
        if (!message) {
          return ack?.({ ok: false, error: "Message not found." });
        }

        if (message.type === "system") {
          return ack?.({ ok: false, error: "System messages cannot be edited." });
        }

        if (!message.sender || message.sender.toString() !== user.id) {
          return ack?.({
            ok: false,
            error: "You can only edit your own messages.",
          });
        }

        const contentCheck = validateEditedContent(
          content,
          Boolean(message.imageUrl)
        );
        if (!contentCheck.ok) {
          return ack?.({ ok: false, error: contentCheck.error });
        }

        message.content = contentCheck.value;
        message.isEdited = true;
        message.editedAt = new Date();
        await message.save();

        const serialized = message.toJSON();
        io.to(roomId).emit("messageEdited", serialized);

        return ack?.({ ok: true, message: serialized });
      } catch (err) {
        console.error("[socket] editMessage error:", err);
        return ack?.({ ok: false, error: "Failed to edit message." });
      }
    });

    /**
     * Event: deleteMessage
     * Allows a user to delete their own message in real time and broadcasts `messageDeleted`.
     */
    socket.on("deleteMessage", async ({ roomId, messageId } = {}, ack) => {
      try {
        if (!isValidObjectId(roomId) || !isValidObjectId(messageId)) {
          return ack?.({ ok: false, error: "Invalid room or message ID." });
        }

        const message = await Message.findOne({ _id: messageId, room: roomId });
        if (!message) {
          return ack?.({ ok: false, error: "Message not found." });
        }

        if (message.type === "system") {
          return ack?.({ ok: false, error: "System messages cannot be deleted." });
        }

        if (!message.sender || message.sender.toString() !== user.id) {
          return ack?.({
            ok: false,
            error: "You can only delete your own messages.",
          });
        }

        await message.deleteOne();
        io.to(roomId).emit("messageDeleted", { roomId, messageId });

        return ack?.({ ok: true, messageId });
      } catch (err) {
        console.error("[socket] deleteMessage error:", err);
        return ack?.({ ok: false, error: "Failed to delete message." });
      }
    });

    /**
     * Event: typing
     */
    socket.on("typing", ({ roomId, isTyping } = {}) => {
      if (!roomId) return;
      socket.to(roomId).emit("typing", {
        roomId,
        userId: user.id,
        username: user.username,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on("disconnect", async () => {
      const session = presenceStore.removeSocket(socket.id);
      if (session?.roomId) {
        socket.to(session.roomId).emit("typing", {
          roomId: session.roomId,
          userId: user.id,
          username: user.username,
          isTyping: false,
        });
        broadcastOnlineUsers(io, session.roomId);
      }

      try {
        await User.findByIdAndUpdate(user.id, { lastSeen: new Date() });
      } catch {
        // Non-fatal on disconnect
      }
    });
  });
}
