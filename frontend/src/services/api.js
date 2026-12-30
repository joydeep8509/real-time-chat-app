import { API_URL } from "@/constants/config";

async function request(path, options = {}) {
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

  return data;
}

export const api = {
  register(username, password) {
    return request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },

  login(username, password) {
    return request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },

  guestLogin(username) {
    return request("/api/auth/guest", {
      method: "POST",
      body: JSON.stringify({ username }),
    });
  },

  getMe(token) {
    return request("/api/auth/me", { token });
  },

  listRooms(token) {
    return request("/api/rooms", { token });
  },

  createRoom(token, name, description) {
    return request("/api/rooms", {
      method: "POST",
      token,
      body: JSON.stringify({ name, description }),
    });
  },

  getOrCreateDirectRoom(token, targetUserId) {
    return request("/api/rooms/direct", {
      method: "POST",
      token,
      body: JSON.stringify({ targetUserId }),
    });
  },

  getRoomMessages(token, roomId, before) {
    const params = new URLSearchParams({ limit: "50" });
    if (before) params.set("before", before);
    return request(`/api/rooms/${roomId}/messages?${params.toString()}`, {
      token,
    });
  },
};
