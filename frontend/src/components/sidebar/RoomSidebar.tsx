import { memo, useDeferredValue, useMemo, useState } from "react";
import { Hash, LogOut, Plus, Search, X } from "lucide-react";
import { Avatar } from "@/components/common/Avatar";
import type { Room, User } from "@/types/chat";
import styles from "./RoomSidebar.module.css";

interface RoomSidebarProps {
  user: User;
  rooms: Room[];
  activeRoomId: string | null;
  isLoading: boolean;
  onSelectRoom: (roomId: string) => void;
  onOpenCreateModal: () => void;
  onCloseMobile: () => void;
  onLogout: () => void;
}

export const RoomSidebar = memo(function RoomSidebar({
  user,
  rooms,
  activeRoomId,
  isLoading,
  onSelectRoom,
  onOpenCreateModal,
  onCloseMobile,
  onLogout,
}: RoomSidebarProps) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const { groupRooms, directRooms } = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const filtered = q
      ? rooms.filter((room) => {
          const label = (room.displayName || room.name).toLowerCase();
          return (
            label.includes(q) || room.description.toLowerCase().includes(q)
          );
        })
      : rooms;

    return {
      groupRooms: filtered.filter((r) => r.type === "group"),
      directRooms: filtered.filter((r) => r.type === "direct"),
    };
  }, [rooms, deferredQuery]);

  return (
    <aside className={styles.sidebar} aria-label="Chat rooms navigation">
      <header className={styles.topBar}>
        <div className={styles.userChip}>
          <Avatar name={user.username} color={user.avatarColor} size="md" online />
          <div className={styles.userMeta}>
            <span className={styles.username}>{user.username}</span>
            <span className={styles.userRole}>
              {user.isGuest ? "Guest session" : "Registered"}
            </span>
          </div>
        </div>

        <div className={styles.topActions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onOpenCreateModal}
            title="Create new room"
            aria-label="Create new room"
          >
            <Plus size={19} />
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onLogout}
            title="Log out"
            aria-label="Log out"
          >
            <LogOut size={18} />
          </button>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.mobileCloseBtn}`}
            onClick={onCloseMobile}
            aria-label="Close rooms drawer"
          >
            <X size={19} />
          </button>
        </div>
      </header>

      <div className={styles.searchBox}>
        <div className={styles.searchWrap}>
          <Search size={15} />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Search rooms or chats..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search rooms"
          />
        </div>
      </div>

      <div className={styles.listScroll}>
        <div className={styles.sectionHeader}>
          <span>Chat Rooms ({groupRooms.length})</span>
        </div>

        {isLoading ? (
          <div className={styles.emptyState}>Loading rooms...</div>
        ) : groupRooms.length === 0 ? (
          <div className={styles.emptyState}>No matching rooms found.</div>
        ) : (
          groupRooms.map((room) => (
            <button
              key={room.id}
              type="button"
              className={`${styles.roomItem} ${
                room.id === activeRoomId ? styles.roomItemActive : ""
              }`}
              onClick={() => onSelectRoom(room.id)}
            >
              <span className={styles.roomIcon} aria-hidden="true">
                <Hash size={18} />
              </span>
              <div className={styles.roomInfo}>
                <div className={styles.roomName}>{room.name}</div>
                <div className={styles.roomDesc}>
                  {room.description || "Group conversation"}
                </div>
              </div>
            </button>
          ))
        )}

        {directRooms.length > 0 && (
          <>
            <div className={styles.sectionHeader}>
              <span>Direct Messages ({directRooms.length})</span>
            </div>
            {directRooms.map((room) => {
              const title = room.displayName || room.name;
              return (
                <button
                  key={room.id}
                  type="button"
                  className={`${styles.roomItem} ${
                    room.id === activeRoomId ? styles.roomItemActive : ""
                  }`}
                  onClick={() => onSelectRoom(room.id)}
                >
                  <Avatar
                    name={title}
                    color={room.peer?.avatarColor || "#027eb5"}
                    size="md"
                  />
                  <div className={styles.roomInfo}>
                    <div className={styles.roomName}>{title}</div>
                    <div className={styles.roomDesc}>Direct 1-to-1 chat</div>
                  </div>
                </button>
              );
            })}
          </>
        )}
      </div>
    </aside>
  );
});
