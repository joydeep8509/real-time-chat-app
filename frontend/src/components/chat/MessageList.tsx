import { Fragment, memo, useEffect, useRef } from "react";
import { formatDateDivider, isSameDay } from "@/utils/formatTime";
import { MessageBubble } from "./MessageBubble";
import type { ChatMessage } from "@/types/chat";
import styles from "./MessageList.module.css";

interface MessageListProps {
  messages: ChatMessage[];
  currentUserId: string;
  isLoading: boolean;
  hasMore: boolean;
  isLoadingOlder: boolean;
  onLoadOlder: () => void;
  onEditMessage: (
    messageId: string,
    content: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteMessage: (
    messageId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onPreviewImage: (src: string, caption?: string) => void;
}

export const MessageList = memo(function MessageList({
  messages,
  currentUserId,
  isLoading,
  hasMore,
  isLoadingOlder,
  onLoadOlder,
  onEditMessage,
  onDeleteMessage,
  onPreviewImage,
}: MessageListProps) {
  const endRef = useRef<HTMLDivElement | null>(null);
  const prevLastIdRef = useRef<string | null>(null);

  useEffect(() => {
    const lastId = messages[messages.length - 1]?.id ?? null;
    if (lastId && lastId !== prevLastIdRef.current) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevLastIdRef.current = lastId;
  }, [messages]);

  if (isLoading) {
    return (
      <div className={styles.viewport}>
        <div className={styles.centerState}>Loading chat history...</div>
      </div>
    );
  }

  return (
    <div className={styles.viewport} role="log" aria-live="polite">
      {hasMore && (
        <div className={styles.loadMoreWrap}>
          <button
            type="button"
            className={styles.loadMoreBtn}
            onClick={onLoadOlder}
            disabled={isLoadingOlder}
          >
            {isLoadingOlder ? "Loading older messages..." : "Load older messages"}
          </button>
        </div>
      )}

      {messages.length === 0 ? (
        <div className={styles.centerState}>
          No messages yet. Say hello or share an image to start the conversation!
        </div>
      ) : (
        messages.map((msg, idx) => {
          const prev = idx > 0 ? messages[idx - 1] : null;
          const showDate = !prev || !isSameDay(prev.createdAt, msg.createdAt);
          const isOwn = msg.senderId === currentUserId;
          const showSender =
            showDate || !prev || prev.senderId !== msg.senderId;

          return (
            <Fragment key={msg.id}>
              {showDate && (
                <div className={styles.dateDivider}>
                  <span className={styles.dateBadge}>
                    {formatDateDivider(msg.createdAt)}
                  </span>
                </div>
              )}
              <MessageBubble
                message={msg}
                isOwn={isOwn}
                showSender={showSender}
                onEditMessage={onEditMessage}
                onDeleteMessage={onDeleteMessage}
                onPreviewImage={onPreviewImage}
              />
            </Fragment>
          );
        })
      )}

      <div ref={endRef} />
    </div>
  );
});
