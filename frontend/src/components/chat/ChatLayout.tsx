import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRooms } from "@/hooks/useRooms";
import { useChatSocket } from "@/hooks/useChatSocket";
import { RoomSidebar } from "@/components/sidebar/RoomSidebar";
import { CreateRoomModal } from "@/components/sidebar/CreateRoomModal";
import { ChatRoom } from "./ChatRoom";
import { OnlineUsersList } from "./OnlineUsersList";
import styles from "./ChatLayout.module.css";

const DESKTOP_PRESENCE_BP = 1060;

export function ChatLayout() {
  const { user, token, logout } = useAuth();
  const {
    rooms,
    activeRoom,
    activeRoomId,
    setActiveRoomId,
    isLoading: isLoadingRooms,
    createRoom,
    openDirectRoom,
  } = useRooms(token);

  const {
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
  } = useChatSocket({
    token,
    roomId: activeRoomId,
    currentUserId: user?.id ?? null,
  });

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showPresencePanel, setShowPresencePanel] = useState(() =>
    typeof window !== "undefined"
      ? window.innerWidth > DESKTOP_PRESENCE_BP
      : true
  );

  useEffect(() => {
    const media = window.matchMedia(`(min-width: ${DESKTOP_PRESENCE_BP + 1}px)`);
    const handleChange = (e: MediaQueryListEvent) => {
      setShowPresencePanel(e.matches);
      if (e.matches) setMobileSidebarOpen(false);
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  const handleSelectRoom = useCallback(
    (roomId: string) => {
      setActiveRoomId(roomId);
      setMobileSidebarOpen(false);
    },
    [setActiveRoomId]
  );

  const handleCreateRoom = useCallback(
    async (name: string, description: string) => {
      await createRoom(name, description);
      setMobileSidebarOpen(false);
    },
    [createRoom]
  );

  const handleStartDirectChat = useCallback(
    async (targetUserId: string) => {
      try {
        await openDirectRoom(targetUserId);
        setMobileSidebarOpen(false);
        if (window.innerWidth <= DESKTOP_PRESENCE_BP) {
          setShowPresencePanel(false);
        }
      } catch (err) {
        console.error("[ChatLayout] Failed to open direct chat:", err);
      }
    },
    [openDirectRoom]
  );

  const handleOpenCreateModal = useCallback(() => setShowCreateModal(true), []);
  const handleCloseMobileSidebar = useCallback(
    () => setMobileSidebarOpen(false),
    []
  );
  const handleClosePresence = useCallback(() => setShowPresencePanel(false), []);
  const handleToggleSidebar = useCallback(() => {
    setMobileSidebarOpen((v) => {
      if (!v && window.innerWidth <= DESKTOP_PRESENCE_BP) {
        setShowPresencePanel(false);
      }
      return !v;
    });
  }, []);
  const handleTogglePresence = useCallback(() => {
    setShowPresencePanel((v) => {
      if (!v) setMobileSidebarOpen(false);
      return !v;
    });
  }, []);

  if (!user) return null;

  const showOverlayBackdrop =
    mobileSidebarOpen ||
    (showPresencePanel &&
      typeof window !== "undefined" &&
      window.innerWidth <= DESKTOP_PRESENCE_BP);

  return (
    <div className={styles.shell}>
      {showOverlayBackdrop && (
        <div
          className={styles.drawerBackdrop}
          onClick={() => {
            setMobileSidebarOpen(false);
            if (window.innerWidth <= DESKTOP_PRESENCE_BP) {
              setShowPresencePanel(false);
            }
          }}
          aria-hidden="true"
        />
      )}

      <div
        className={`${styles.sidebarSlot} ${
          mobileSidebarOpen ? "" : styles.sidebarHidden
        }`}
      >
        <RoomSidebar
          user={user}
          rooms={rooms}
          activeRoomId={activeRoomId}
          isLoading={isLoadingRooms}
          onSelectRoom={handleSelectRoom}
          onOpenCreateModal={handleOpenCreateModal}
          onCloseMobile={handleCloseMobileSidebar}
          onLogout={logout}
        />
      </div>

      <ChatRoom
        room={activeRoom}
        currentUserId={user.id}
        messages={messages}
        onlineCount={onlineUsers.length}
        typingUsers={typingUsers}
        isLoadingHistory={isLoadingHistory}
        hasMoreHistory={hasMoreHistory}
        isLoadingOlder={isLoadingOlder}
        connectionState={connectionState}
        socketError={socketError}
        onSendMessage={sendMessage}
        onEditMessage={editMessage}
        onDeleteMessage={deleteMessage}
        onTypingChange={emitTyping}
        onLoadOlder={loadOlderMessages}
        onToggleSidebar={handleToggleSidebar}
        onTogglePresence={handleTogglePresence}
      />

      {showPresencePanel && (
        <div className={styles.presenceSlot}>
          <OnlineUsersList
            users={onlineUsers}
            currentUserId={user.id}
            onStartDirectChat={handleStartDirectChat}
            onCloseMobile={handleClosePresence}
          />
        </div>
      )}

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateRoom}
        />
      )}
    </div>
  );
}
