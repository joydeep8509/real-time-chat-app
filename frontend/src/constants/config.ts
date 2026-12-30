export const API_URL =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, "") || "http://localhost:5000";

export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL?.replace(/\/+$/, "") || API_URL;

export const STORAGE_KEYS = {
  AUTH_TOKEN: "pulsechat_token",
  AUTH_USER: "pulsechat_user",
} as const;

export const SOCKET_EVENTS = {
  JOIN_ROOM: "joinRoom",
  CHAT_MESSAGE: "chatMessage",
  EDIT_MESSAGE: "editMessage",
  MESSAGE_EDITED: "messageEdited",
  DELETE_MESSAGE: "deleteMessage",
  MESSAGE_DELETED: "messageDeleted",
  TYPING: "typing",
  ONLINE_USERS: "onlineUsers",
  ROOM_CREATED: "roomCreated",
} as const;

export const LIMITS = {
  USERNAME_MIN: 2,
  USERNAME_MAX: 30,
  PASSWORD_MIN: 6,
  ROOM_NAME_MIN: 2,
  ROOM_NAME_MAX: 50,
  MESSAGE_MAX: 2000,
  TYPING_IDLE_MS: 2000,
  IMAGE_MAX_RAW_BYTES: 8 * 1024 * 1024, // 8 MB before compression
  IMAGE_MAX_DIMENSION: 1280,
  IMAGE_QUALITY: 0.82,
  IMAGE_MAX_DATA_URL_CHARS: 2_000_000,
} as const;

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;
