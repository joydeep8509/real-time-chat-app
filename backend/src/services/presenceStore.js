/**
 * Tracks active Socket.io connections per room.
 * Handles multi-tab sessions for the same user cleanly without duplicate entries.
 */
class PresenceStore {
  constructor() {
    /** @type {Map<string, { userId: string, username: string, avatarColor: string, isGuest: boolean, roomId: string | null }>} */
    this.sockets = new Map();
    /** @type {Map<string, Set<string>>} */
    this.roomSockets = new Map();
  }

  registerSocket(socketId, user) {
    this.sockets.set(socketId, {
      userId: user.id,
      username: user.username,
      avatarColor: user.avatarColor || "#00a884",
      isGuest: Boolean(user.isGuest),
      roomId: null,
    });
  }

  joinRoom(socketId, nextRoomId) {
    const entry = this.sockets.get(socketId);
    if (!entry) return { previousRoomId: null };

    const previousRoomId = entry.roomId;
    if (previousRoomId && previousRoomId !== nextRoomId) {
      this._removeSocketFromRoom(socketId, previousRoomId);
    }

    entry.roomId = nextRoomId;
    if (!this.roomSockets.has(nextRoomId)) {
      this.roomSockets.set(nextRoomId, new Set());
    }
    this.roomSockets.get(nextRoomId).add(socketId);

    return { previousRoomId };
  }

  removeSocket(socketId) {
    const entry = this.sockets.get(socketId);
    if (!entry) return null;

    const { roomId } = entry;
    if (roomId) {
      this._removeSocketFromRoom(socketId, roomId);
    }
    this.sockets.delete(socketId);
    return entry;
  }

  getSocketSession(socketId) {
    return this.sockets.get(socketId) || null;
  }

  getRoomUsers(roomId) {
    const socketIds = this.roomSockets.get(roomId);
    if (!socketIds || socketIds.size === 0) return [];

    const uniqueUsers = new Map();
    for (const sid of socketIds) {
      const session = this.sockets.get(sid);
      if (session && !uniqueUsers.has(session.userId)) {
        uniqueUsers.set(session.userId, {
          id: session.userId,
          username: session.username,
          avatarColor: session.avatarColor,
          isGuest: session.isGuest,
        });
      }
    }

    return Array.from(uniqueUsers.values()).sort((a, b) =>
      a.username.localeCompare(b.username)
    );
  }

  _removeSocketFromRoom(socketId, roomId) {
    const set = this.roomSockets.get(roomId);
    if (!set) return;
    set.delete(socketId);
    if (set.size === 0) {
      this.roomSockets.delete(roomId);
    }
  }
}

export const presenceStore = new PresenceStore();
