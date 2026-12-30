import { API_URL } from "@/constants/config";
import type { ChatMessage, Room, User } from "@/types/chat";

interface RequestOptions extends RequestInit {
  token?: string | null;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { token, headers, ...rest } = options;

  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data as T;
}

export const api = {
  register(username: string, password: string) {
    return request<{ user: User; token: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },

  login(username: string, password: string) {
    return request<{ user: User; token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },

  guestLogin(username: string) {
    return request<{ user: User; token: string }>("/api/auth/guest", {
      method: "POST",
      body: JSON.stringify({ username }),
    });
  },

  getMe(token: string) {
    return request<{ user: User }>("/api/auth/me", { token });
  },

  listRooms(token: string | null) {
    return request<{ rooms: Room[] }>("/api/rooms", { token });
  },

  createRoom(token: string | null, name: string, description: string) {
    return request<{ room: Room }>("/api/rooms", {
      method: "POST",
      token,
      body: JSON.stringify({ name, description }),
    });
  },

  getOrCreateDirectRoom(token: string, targetUserId: string) {
    return request<{ room: Room }>("/api/rooms/direct", {
      method: "POST",
      token,
      body: JSON.stringify({ targetUserId }),
    });
  },

  getRoomMessages(token: string | null, roomId: string, before?: string) {
    const params = new URLSearchParams({ limit: "50" });
    if (before) params.set("before", before);
    return request<{ messages: ChatMessage[]; hasMore: boolean }>(
      `/api/rooms/${roomId}/messages?${params.toString()}`,
      { token }
    );
  },
};
