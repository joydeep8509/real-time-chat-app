import { memo } from "react";
import { MessageCircle, X } from "lucide-react";
import { Avatar } from "@/components/common/Avatar";
import type { OnlineUser } from "@/types/chat";
import styles from "./OnlineUsersList.module.css";

interface OnlineUsersListProps {
  users: OnlineUser[];
  currentUserId: string;
  onStartDirectChat: (targetUserId: string) => void;
  onCloseMobile: () => void;
}

export const OnlineUsersList = memo(function OnlineUsersList({
  users,
  currentUserId,
  onStartDirectChat,
  onCloseMobile,
}: OnlineUsersListProps) {
  return (
    <aside className={styles.panel} aria-label="Online users in room">
      <header className={styles.header}>
        <h2 className={styles.title}>
          <span>Online</span>
          <span className={styles.badge}>{users.length}</span>
        </h2>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={onCloseMobile}
          aria-label="Close online users panel"
        >
          <X size={18} />
        </button>
      </header>

      {users.length === 0 ? (
        <p className={styles.empty}>No active users in this room yet.</p>
      ) : (
        <ul className={styles.list}>
          {users.map((member) => {
            const isSelf = member.id === currentUserId;
            return (
              <li key={member.id} className={styles.item}>
                <div className={styles.userInfo}>
                  <Avatar
                    name={member.username}
                    color={member.avatarColor}
                    size="sm"
                    online
                  />
                  <div className={styles.nameWrap}>
                    <span className={styles.name}>
                      {member.username}
                      {isSelf ? " (You)" : ""}
                    </span>
                    <span className={styles.sub}>
                      {member.isGuest ? "Guest" : "Member"}
                    </span>
                  </div>
                </div>

                {!isSelf && (
                  <button
                    type="button"
                    className={styles.dmBtn}
                    onClick={() => onStartDirectChat(member.id)}
                    title={`Message ${member.username}`}
                    aria-label={`Start 1-to-1 chat with ${member.username}`}
                  >
                    <MessageCircle size={15} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
});
