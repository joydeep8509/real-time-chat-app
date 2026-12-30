import { Room } from "../models/Room.js";
import { Message } from "../models/Message.js";
import { User } from "../models/User.js";
import {
  LIMITS,
  buildDirectKey,
  isValidObjectId,
  sanitizeText,
  toSlug,
  validateEditedContent,
  validateRoomName,
} from "../utils/validators.js";
import { presenceStore } from "../services/presenceStore.js";

function serializeRoom(roomDoc, currentUserId = null) {
  const room = roomDoc.toJSON();
  room.onlineCount = presenceStore.getRoomUsers(room.id).length;

  if (room.type === "direct" && Array.isArray(room.participants) && currentUserId) {
    const peer = room.participants.find((p) => {
      const pid = typeof p === "string" ? p : p.id || p._id?.toString();
      return pid !== String(currentUserId);
    });
    if (peer && typeof peer === "object" && peer.username) {
      room.displayName = peer.username;
      room.peer = {
        id: peer.id || peer._id?.toString(),
        username: peer.username,
        avatarColor: peer.avatarColor,
      };
    }
  }
  return room;
}

export async function listRooms(req, res, next) {
  try {
    const userId = req.user?._id || null;
    const filter = userId
      ? {
          $or: [
            { type: "group" },
            { type: "direct", participants: userId },
          ],
        }
      : { type: "group" };

    const rooms = await Room.find(filter)
      .populate("participants", "username avatarColor isGuest")
      .sort({ type: 1, lastMessageAt: -1, createdAt: 1 });

    return res.json({
      rooms: rooms.map((room) => serializeRoom(room, userId)),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createRoom(req, res, next) {
  try {
    const nameCheck = validateRoomName(req.body?.name);
    if (!nameCheck.ok) {
      return res.status(400).json({ error: nameCheck.error });
    }

    const description = sanitizeText(req.body?.description || "").slice(
      0,
      LIMITS.ROOM_DESC_MAX
    );
    const slug = toSlug(nameCheck.value);
    if (!slug) {
      return res.status(400).json({ error: "Room name must include letters or numbers." });
    }

    const existing = await Room.findOne({ slug });
    if (existing) {
      return res.status(409).json({ error: "A room with this name already exists." });
    }

    const room = await Room.create({
      name: nameCheck.value,
      slug,
      description,
      type: "group",
      createdBy: req.user?._id || null,
      participants: req.user ? [req.user._id] : [],
    });

    const serialized = serializeRoom(room, req.user?._id);

    const io = req.app.get("io");
    if (io) {
      io.emit("roomCreated", serialized);
    }

    return res.status(201).json({ room: serialized });
  } catch (err) {
    return next(err);
  }
}

export async function getOrCreateDirectRoom(req, res, next) {
  try {
    const targetUserId = req.body?.targetUserId;
    if (!isValidObjectId(targetUserId)) {
      return res.status(400).json({ error: "Valid targetUserId is required." });
    }

    if (String(targetUserId) === String(req.user._id)) {
      return res.status(400).json({ error: "Cannot start a direct chat with yourself." });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ error: "Target user not found." });
    }

    const directKey = buildDirectKey(req.user._id, targetUser._id);
    let room = await Room.findOne({ directKey }).populate(
      "participants",
      "username avatarColor isGuest"
    );

    if (!room) {
      room = await Room.create({
        name: `${req.user.username} & ${targetUser.username}`,
        slug: `dm-${directKey.replace(":", "-")}`,
        description: "Direct 1-to-1 conversation",
        type: "direct",
        directKey,
        participants: [req.user._id, targetUser._id],
        createdBy: req.user._id,
      });
      await room.populate("participants", "username avatarColor isGuest");
    }

    return res.status(200).json({ room: serializeRoom(room, req.user._id) });
  } catch (err) {
    return next(err);
  }
}

export async function getRoomMessages(req, res, next) {
  try {
    const { roomId } = req.params;
    if (!isValidObjectId(roomId)) {
      return res.status(400).json({ error: "Invalid room ID." });
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ error: "Room not found." });
    }

    if (
      room.type === "direct" &&
      (!req.user ||
        !room.participants.some((id) => id.toString() === req.user._id.toString()))
    ) {
      return res.status(403).json({ error: "Access denied to this direct conversation." });
    }

    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const before = req.query.before ? new Date(String(req.query.before)) : null;

    const query = { room: room._id };
    if (before && !Number.isNaN(before.getTime())) {
      query.createdAt = { $lt: before };
    }

    const docs = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(limit + 1);

    const hasMore = docs.length > limit;
    const sliced = hasMore ? docs.slice(0, limit) : docs;
    const messages = sliced.reverse().map((doc) => doc.toJSON());

    return res.json({ messages, hasMore });
  } catch (err) {
    return next(err);
  }
}

export async function updateRoomMessage(req, res, next) {
  try {
    const { roomId, messageId } = req.params;
    if (!isValidObjectId(roomId) || !isValidObjectId(messageId)) {
      return res.status(400).json({ error: "Invalid room or message ID." });
    }

    const message = await Message.findOne({ _id: messageId, room: roomId });
    if (!message) {
      return res.status(404).json({ error: "Message not found." });
    }

    if (!message.sender || message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "You can only edit your own messages." });
    }

    const contentCheck = validateEditedContent(
      req.body?.content,
      Boolean(message.imageUrl)
    );
    if (!contentCheck.ok) {
      return res.status(400).json({ error: contentCheck.error });
    }

    message.content = contentCheck.value;
    message.isEdited = true;
    message.editedAt = new Date();
    await message.save();

    const serialized = message.toJSON();
    const io = req.app.get("io");
    if (io) {
      io.to(roomId).emit("messageEdited", serialized);
    }

    return res.json({ message: serialized });
  } catch (err) {
    return next(err);
  }
}

export async function deleteRoomMessage(req, res, next) {
  try {
    const { roomId, messageId } = req.params;
    if (!isValidObjectId(roomId) || !isValidObjectId(messageId)) {
      return res.status(400).json({ error: "Invalid room or message ID." });
    }

    const message = await Message.findOne({ _id: messageId, room: roomId });
    if (!message) {
      return res.status(404).json({ error: "Message not found." });
    }

    if (message.type === "system") {
      return res.status(400).json({ error: "System messages cannot be deleted." });
    }

    if (!message.sender || message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "You can only delete your own messages." });
    }

    await message.deleteOne();

    const io = req.app.get("io");
    if (io) {
      io.to(roomId).emit("messageDeleted", { roomId, messageId });
    }

    return res.json({ ok: true, messageId });
  } catch (err) {
    return next(err);
  }
}
