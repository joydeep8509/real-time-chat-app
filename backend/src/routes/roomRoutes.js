import { Router } from "express";
import {
  createRoom,
  deleteRoomMessage,
  getOrCreateDirectRoom,
  getRoomMessages,
  listRooms,
  updateRoomMessage,
} from "../controllers/roomController.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", optionalAuth, listRooms);
router.post("/", optionalAuth, createRoom);
router.post("/direct", requireAuth, getOrCreateDirectRoom);
router.get("/:roomId/messages", optionalAuth, getRoomMessages);
router.patch("/:roomId/messages/:messageId", requireAuth, updateRoomMessage);
router.delete("/:roomId/messages/:messageId", requireAuth, deleteRoomMessage);

export default router;
