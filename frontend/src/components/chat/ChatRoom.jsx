import { useCallback, useState } from "react";
import { Hash, Menu, Users } from "lucide-react";
import { Avatar } from "@/components/common/Avatar";
import { ConnectionBanner } from "@/components/common/ConnectionBanner";
import { ImageLightbox } from "@/components/common/ImageLightbox";
import { MessageList } from "./MessageList";
import { TypingIndicator, formatTypingLabel } from "./TypingIndicator";
import { MessageInput } from "./MessageInput";
import styles from "./ChatRoom.module.css";

export function ChatRoom({
  room,
  currentUserId,
  messages,
  onlineCount,
  typingUsers,
  isLoadingHistory,
  hasMoreHistory,
  isLoadingOlder,
  connectionState,
  socketError,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onTypingChange,
  onLoadOlder,
  onToggleSidebar,
  onTogglePresence,
}) {
  const [lightbox, setLightbox] = useState(null);

  const handlePreviewImage = useCallback((src, caption) => {
    setLightbox({ src, caption });
  }, []);

  const handleCloseLightbox = useCallback(() => {
    setLightbox(null);
  }, []);

  if (!room) {
    return (
      <section className={styles.chatRoom}>
        <header className={styles.header}>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.mobileMenuBtn}`}
            onClick={onToggleSidebar}
            aria-label="Open rooms sidebar"
          >
            <Menu size={20} />
          </button>
        </header>
        <div className={styles.emptyRoom}>
          <h2>Select a chat room</h2>
          <p>Choose an existing room on the left or create a new one.</p>
        </div>
      </section>
    );
  }

  const roomTitle = room.displayName || room.name;
  const typingSummary = formatTypingLabel(typingUsers);

  return (
    <section className={styles.chatRoom} aria-label={`Chat room ${roomTitle}`}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.mobileMenuBtn}`}
            onClick={onToggleSidebar}
            aria-label="Toggle rooms sidebar"
          >
            <Menu size={20} />
          </button>

          {room.type === "direct" ? (
            <Avatar
              name={roomTitle}
              color={room.peer?.avatarColor || "#027eb5"}
              size="md"
            />
          ) : (
            <span className={styles.roomBadge} aria-hidden="true">
              <Hash size={19} />
            </span>
          )}

          <div className={styles.titleBlock}>
            <h1 className={styles.roomTitle}>{roomTitle}</h1>
            <p
              className={`${styles.roomSub} ${
                typingSummary ? styles.roomSubTyping : ""
              }`}
            >
              {typingSummary
                ? typingSummary
                : room.type === "direct"
                  ? "Direct 1-to-1 conversation"
                  : room.description || `${onlineCount} online`}
            </p>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onTogglePresence}
            aria-label="Toggle online users list"
          >
            <Users size={18} />
            <span>{onlineCount}</span>
          </button>
        </div>
      </header>

      <ConnectionBanner state={connectionState} error={socketError} />

      <MessageList
        messages={messages}
        currentUserId={currentUserId}
        isLoading={isLoadingHistory}
        hasMore={hasMoreHistory}
        isLoadingOlder={isLoadingOlder}
        onLoadOlder={onLoadOlder}
        onEditMessage={onEditMessage}
        onDeleteMessage={onDeleteMessage}
        onPreviewImage={handlePreviewImage}
      />

      <TypingIndicator typingUsers={typingUsers} />

      <MessageInput
        disabled={connectionState !== "connected"}
        placeholder={`Message ${room.type === "group" ? `#${roomTitle}` : roomTitle}`}
        onSendMessage={onSendMessage}
        onTypingChange={onTypingChange}
      />

      {lightbox && (
        <ImageLightbox
          src={lightbox.src}
          caption={lightbox.caption}
          onClose={handleCloseLightbox}
        />
      )}
    </section>
  );
}
