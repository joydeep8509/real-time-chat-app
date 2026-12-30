import { useCallback, useEffect, useState } from "react";
import { api } from "@/services/api";
import { SOCKET_EVENTS } from "@/constants/config";
import { getSocket } from "@/services/socket";
import type { Room } from "@/types/chat";

export function useRooms(token: string | null) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshRooms = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const { rooms: fetched } = await api.listRooms(token);
      setRooms(fetched);
      setActiveRoomId((prev) => {
        if (prev && fetched.some((r) => r.id === prev)) return prev;
        return fetched[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load rooms.");
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refreshRooms();
  }, [refreshRooms]);

  useEffect(() => {
    if (!token) return;
    const socket = getSocket(token);

    const handleRoomCreated = (newRoom: Room) => {
      setRooms((prev) => {
        if (prev.some((r) => r.id === newRoom.id)) return prev;
        return [newRoom, ...prev];
      });
    };

    socket.on(SOCKET_EVENTS.ROOM_CREATED, handleRoomCreated);
    return () => {
      socket.off(SOCKET_EVENTS.ROOM_CREATED, handleRoomCreated);
    };
  }, [token]);

  const createRoom = useCallback(
    async (name: string, description: string) => {
      if (!token) throw new Error("Not authenticated.");
      const { room } = await api.createRoom(token, name, description);
      setRooms((prev) =>
        prev.some((r) => r.id === room.id) ? prev : [room, ...prev]
      );
      setActiveRoomId(room.id);
      return room;
    },
    [token]
  );

  const openDirectRoom = useCallback(
    async (targetUserId: string) => {
      if (!token) throw new Error("Not authenticated.");
      const { room } = await api.getOrCreateDirectRoom(token, targetUserId);
      setRooms((prev) => {
        if (prev.some((r) => r.id === room.id)) return prev;
        return [...prev, room];
      });
      setActiveRoomId(room.id);
      return room;
    },
    [token]
  );

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? null;

  return {
    rooms,
    activeRoom,
    activeRoomId,
    setActiveRoomId,
    isLoading,
    error,
    refreshRooms,
    createRoom,
    openDirectRoom,
  };
}
