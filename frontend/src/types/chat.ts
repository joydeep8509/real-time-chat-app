export interface User {
  id: string;
  username: string;
  avatarColor: string;
  isGuest: boolean;
  lastSeen?: string;
}

export interface RoomPeer {
  id: string;
  username: string;
  avatarColor: string;
}

export interface Room {
  id: string;
  name: string;
  displayName?: string;
  slug: string;
  description: string;
  type: "group" | "direct";
  onlineCount: number;
  lastMessageAt: string;
  peer?: RoomPeer;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string | null;
  senderUsername: string;
  senderAvatarColor?: string;
  recipientId?: string | null;
  content: string;
  imageUrl?: string | null;
  type: "text" | "image" | "system";
  isEdited?: boolean;
  editedAt?: string | null;
  createdAt: string;
}

export interface SendMessageInput {
  content: string;
  imageUrl?: string | null;
}

export interface OnlineUser {
  id: string;
  username: string;
  avatarColor: string;
  isGuest: boolean;
}

export interface TypingPayload {
  roomId: string;
  userId: string;
  username: string;
  isTyping: boolean;
}

export interface OnlineUsersPayload {
  roomId: string;
  users: OnlineUser[];
}

export interface JoinRoomAck {
  ok: boolean;
  roomId?: string;
  messages?: ChatMessage[];
  hasMore?: boolean;
  onlineUsers?: OnlineUser[];
  error?: string;
}

export interface MessageAck {
  ok: boolean;
  message?: ChatMessage;
  error?: string;
}

export interface DeleteMessageAck {
  ok: boolean;
  messageId?: string;
  error?: string;
}

export interface MessageDeletedPayload {
  roomId: string;
  messageId: string;
}

export type ConnectionState = "connected" | "connecting" | "disconnected";
