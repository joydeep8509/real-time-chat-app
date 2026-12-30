import { useCallback, useEffect, useRef, useState } from "react";
import { LIMITS, SOCKET_EVENTS } from "@/constants/config";
import { api } from "@/services/api";
import { getSocket } from "@/services/socket";

export function useChatSocket({ token, roomId, currentUserId }) {
  const [messages, setMessages] = useState([]);
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [connectionState, setConnectionState] = useState("connecting");
  const [socketError, setSocketError] = useState(null);

  const typingMapRef = useRef(new Map());
  const typingTimersRef = useRef(new Map());
  const activeRoomRef = useRef(roomId);
  activeRoomRef.current = roomId;

  const clearAllTyping = useCallback(() => {
    for (const timer of typingTimersRef.current.values()) {
      window.clearTimeout(timer);
    }
    typingTimersRef.current.clear();
    typingMapRef.current.clear();
    setTypingUsers([]);
  }, []);

  useEffect(() => {
    if (!token) return;
    const socket = getSocket(token);

    const handleConnect = () => {
      setConnectionState("connected");
      setSocketError(null);
      if (activeRoomRef.current) {
        socket.emit(
          SOCKET_EVENTS.JOIN_ROOM,
          { roomId: activeRoomRef.current },
          (ack) => {
            if (ack?.ok && ack.roomId === activeRoomRef.current) {
              setMessages(ack.messages ?? []);
              setHasMoreHistory(Boolean(ack.hasMore));
              setOnlineUsers(ack.onlineUsers ?? []);
            }
          }
        );
      }
    };

    const handleDisconnect = () => {
      setConnectionState("disconnected");
    };

    const handleConnectError = (err) => {
      setConnectionState("disconnected");
      setSocketError(err?.message || "Unable to connect to chat server.");
    };

    const handleChatMessage = (message) => {
      if (message.roomId !== activeRoomRef.current) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    };

    const handleMessageEdited = (updated) => {
      if (updated.roomId !== activeRoomRef.current) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m))
      );
    };

    const handleMessageDeleted = (payload) => {
      if (payload.roomId !== activeRoomRef.current) return;
      setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
    };

    const handleOnlineUsers = (payload) => {
      if (payload.roomId !== activeRoomRef.current) return;
      setOnlineUsers(payload.users ?? []);
    };

    const handleTyping = (payload) => {
      if (payload.roomId !== activeRoomRef.current) return;
      if (payload.userId === currentUserId) return;

      const existingTimer = typingTimersRef.current.get(payload.userId);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
        typingTimersRef.current.delete(payload.userId);
      }

      if (payload.isTyping) {
        typingMapRef.current.set(payload.userId, payload.username);
        // Auto-expire safeguard if a peer drops connection while typing
        const timer = window.setTimeout(() => {
          typingMapRef.current.delete(payload.userId);
          typingTimersRef.current.delete(payload.userId);
          setTypingUsers(Array.from(typingMapRef.current.values()));
        }, LIMITS.TYPING_EXPIRE_MS);
        typingTimersRef.current.set(payload.userId, timer);
      } else {
        typingMapRef.current.delete(payload.userId);
      }

      setTypingUsers(Array.from(typingMapRef.current.values()));
    };

    if (socket.connected) {
      setConnectionState("connected");
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, handleChatMessage);
    socket.on(SOCKET_EVENTS.MESSAGE_EDITED, handleMessageEdited);
    socket.on(SOCKET_EVENTS.MESSAGE_DELETED, handleMessageDeleted);
    socket.on(SOCKET_EVENTS.ONLINE_USERS, handleOnlineUsers);
    socket.on(SOCKET_EVENTS.TYPING, handleTyping);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE, handleChatMessage);
      socket.off(SOCKET_EVENTS.MESSAGE_EDITED, handleMessageEdited);
      socket.off(SOCKET_EVENTS.MESSAGE_DELETED, handleMessageDeleted);
      socket.off(SOCKET_EVENTS.ONLINE_USERS, handleOnlineUsers);
      socket.off(SOCKET_EVENTS.TYPING, handleTyping);
      clearAllTyping();
    };
  }, [token, currentUserId, clearAllTyping]);

  useEffect(() => {
    if (!token || !roomId) {
      setMessages([]);
      setOnlineUsers([]);
      clearAllTyping();
      return;
    }

    const socket = getSocket(token);
    clearAllTyping();
    setSocketError(null);
    setIsLoadingHistory(true);

    let cancelled = false;

    socket.emit(SOCKET_EVENTS.JOIN_ROOM, { roomId }, (ack) => {
      if (cancelled) return;
      setIsLoadingHistory(false);
      if (ack?.ok) {
        setMessages(ack.messages ?? []);
        setHasMoreHistory(Boolean(ack.hasMore));
        setOnlineUsers(ack.onlineUsers ?? []);
      } else {
        setSocketError(ack?.error || "Could not join room.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [token, roomId, clearAllTyping]);

  const sendMessage = useCallback(
    async ({ content, imageUrl }) => {
      if (!token || !roomId) return false;
      const trimmed = (content || "").trim();
      if (!trimmed && !imageUrl) return false;

      const socket = getSocket(token);
      return new Promise((resolve) => {
        socket.emit(
          SOCKET_EVENTS.CHAT_MESSAGE,
          { roomId, content: trimmed, imageUrl: imageUrl || null },
          (ack) => {
            if (ack?.ok) {
              setSocketError(null);
              resolve(true);
            } else {
              setSocketError(ack?.error || "Failed to send message.");
              resolve(false);
            }
          }
        );
      });
    },
    [token, roomId]
  );

  const editMessage = useCallback(
    async (messageId, content) => {
      if (!token || !roomId) {
        return { ok: false, error: "Not connected to a room." };
      }

      const socket = getSocket(token);
      return new Promise((resolve) => {
        socket.emit(
          SOCKET_EVENTS.EDIT_MESSAGE,
          { roomId, messageId, content: content.trim() },
          (ack) => {
            if (ack?.ok) {
              setSocketError(null);
              resolve({ ok: true });
            } else {
              resolve({
                ok: false,
                error: ack?.error || "Failed to edit message.",
              });
            }
          }
        );
      });
    },
    [token, roomId]
  );

  const deleteMessage = useCallback(
    async (messageId) => {
      if (!token || !roomId) {
        return { ok: false, error: "Not connected to a room." };
      }

      const socket = getSocket(token);
      return new Promise((resolve) => {
        socket.emit(
          SOCKET_EVENTS.DELETE_MESSAGE,
          { roomId, messageId },
          (ack) => {
            if (ack?.ok) {
              setSocketError(null);
              resolve({ ok: true });
            } else {
              resolve({
                ok: false,
                error: ack?.error || "Failed to delete message.",
              });
            }
          }
        );
      });
    },
    [token, roomId]
  );

  const emitTyping = useCallback(
    (isTyping) => {
      if (!token || !roomId) return;
      const socket = getSocket(token);
      socket.emit(SOCKET_EVENTS.TYPING, { roomId, isTyping });
    },
    [token, roomId]
  );

  const loadOlderMessages = useCallback(async () => {
    if (!token || !roomId || !hasMoreHistory || isLoadingOlder) return;
    const oldest = messages[0];
    if (!oldest) return;

    setIsLoadingOlder(true);
    try {
      const { messages: older, hasMore } = await api.getRoomMessages(
        token,
        roomId,
        oldest.createdAt
      );
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const uniqueOlder = older.filter((m) => !seen.has(m.id));
        return [...uniqueOlder, ...prev];
      });
      setHasMoreHistory(hasMore);
    } catch (err) {
      setSocketError(
        err instanceof Error ? err.message : "Failed to load older messages."
      );
    } finally {
      setIsLoadingOlder(false);
    }
  }, [token, roomId, hasMoreHistory, isLoadingOlder, messages]);

  return {
    messages,
    hasMoreHistory,
    isLoadingHistory,
    isLoadingOlder,
    onlineUsers,
    typingUsers,
    connectionState,
    socketError,
    sendMessage,
    editMessage,
    deleteMessage,
    emitTyping,
    loadOlderMessages,
  };
}
