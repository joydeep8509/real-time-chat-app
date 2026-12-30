import { memo, useState, type FormEvent, type KeyboardEvent } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { LIMITS } from "@/constants/config";
import { formatMessageTime } from "@/utils/formatTime";
import { validateMessage } from "@/utils/validation";
import type { ChatMessage } from "@/types/chat";
import styles from "./MessageBubble.module.css";

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  showSender: boolean;
  onEditMessage: (
    messageId: string,
    content: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteMessage: (
    messageId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onPreviewImage: (src: string, caption?: string) => void;
}

export const MessageBubble = memo(function MessageBubble({
  message,
  isOwn,
  showSender,
  onEditMessage,
  onDeleteMessage,
  onPreviewImage,
}: MessageBubbleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  if (message.type === "system") {
    return (
      <div className={styles.systemRow}>
        <span className={styles.systemPill}>{message.content}</span>
      </div>
    );
  }

  const startEdit = () => {
    setConfirmingDelete(false);
    setDraft(message.content);
    setActionError(null);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setActionError(null);
    setDraft(message.content);
  };

  const saveEdit = async () => {
    const err = validateMessage(draft, Boolean(message.imageUrl));
    if (err) {
      setActionError(err);
      return;
    }

    if (draft.trim() === message.content) {
      setIsEditing(false);
      return;
    }

    setIsBusy(true);
    const result = await onEditMessage(message.id, draft.trim());
    setIsBusy(false);

    if (result.ok) {
      setIsEditing(false);
      setActionError(null);
    } else {
      setActionError(result.error || "Could not save edit.");
    }
  };

  const handleConfirmDelete = async () => {
    setIsBusy(true);
    const result = await onDeleteMessage(message.id);
    setIsBusy(false);

    if (!result.ok) {
      setConfirmingDelete(false);
      setActionError(result.error || "Could not delete message.");
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void saveEdit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      cancelEdit();
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isBusy) void saveEdit();
    }
  };

  return (
    <div className={`${styles.row} ${isOwn ? styles.rowOwn : styles.rowOther}`}>
      <article
        className={`${styles.bubble} ${
          isOwn ? styles.bubbleOwn : styles.bubbleOther
        }`}
      >
        {(showSender || (isOwn && !isEditing)) && (
          <div className={styles.topRow}>
            {showSender ? (
              <div
                className={styles.sender}
                style={{
                  color: isOwn
                    ? "#008069"
                    : message.senderAvatarColor || "#027eb5",
                }}
              >
                {isOwn
                  ? `${message.senderUsername} (You)`
                  : message.senderUsername}
              </div>
            ) : (
              <span />
            )}

            {isOwn && !isEditing && (
              <div
                className={`${styles.actionGroup} ${
                  confirmingDelete ? styles.actionGroupVisible : ""
                }`}
              >
                {confirmingDelete ? (
                  <span className={styles.confirmDelete}>
                    <span>Delete?</span>
                    <button
                      type="button"
                      className={styles.confirmYesBtn}
                      onClick={() => void handleConfirmDelete()}
                      disabled={isBusy}
                    >
                      {isBusy ? "..." : "Yes"}
                    </button>
                    <button
                      type="button"
                      className={styles.confirmNoBtn}
                      onClick={() => setConfirmingDelete(false)}
                      disabled={isBusy}
                    >
                      No
                    </button>
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={startEdit}
                      title="Edit message"
                      aria-label="Edit message"
                    >
                      <Pencil size={12} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.actionBtn} ${styles.deleteBtn}`}
                      onClick={() => {
                        setActionError(null);
                        setConfirmingDelete(true);
                      }}
                      title="Delete message"
                      aria-label="Delete message"
                    >
                      <Trash2 size={12} />
                      <span>Delete</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {message.imageUrl && (
          <button
            type="button"
            className={styles.imageBtn}
            onClick={() => onPreviewImage(message.imageUrl!, message.content)}
            aria-label="View full-size image"
          >
            <img
              src={message.imageUrl}
              alt={message.content || `Shared by ${message.senderUsername}`}
              className={styles.image}
              loading="lazy"
              decoding="async"
            />
          </button>
        )}

        {isEditing ? (
          <form className={styles.editForm} onSubmit={handleSubmit}>
            <textarea
              className={styles.editTextarea}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (actionError) setActionError(null);
              }}
              onKeyDown={handleKeyDown}
              maxLength={LIMITS.MESSAGE_MAX}
              placeholder={
                message.imageUrl ? "Edit image caption..." : "Edit message..."
              }
              autoFocus
            />
            {actionError && (
              <p className={styles.editError} role="alert">
                {actionError}
              </p>
            )}
            <div className={styles.editActions}>
              <button
                type="button"
                className={styles.editCancelBtn}
                onClick={cancelEdit}
                disabled={isBusy}
              >
                <X size={13} />
                Cancel
              </button>
              <button
                type="submit"
                className={styles.editSaveBtn}
                disabled={isBusy}
              >
                <Check size={13} />
                {isBusy ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        ) : (
          <>
            {message.content && <p className={styles.body}>{message.content}</p>}
            {actionError && (
              <p className={styles.editError} role="alert">
                {actionError}
              </p>
            )}
          </>
        )}

        <div className={styles.meta}>
          {message.isEdited && <span className={styles.editedTag}>(edited)</span>}
          <time dateTime={message.createdAt}>
            {formatMessageTime(message.createdAt)}
          </time>
        </div>
      </article>
    </div>
  );
});
