import { memo } from "react";
import styles from "./TypingIndicator.module.css";

interface TypingIndicatorProps {
  typingUsers: string[];
}

function formatTypingLabel(users: string[]): string {
  if (users.length === 1) return `${users[0]} is typing...`;
  if (users.length === 2) return `${users[0]} and ${users[1]} are typing...`;
  return `${users[0]}, ${users[1]} and ${users.length - 2} others are typing...`;
}

export const TypingIndicator = memo(function TypingIndicator({
  typingUsers,
}: TypingIndicatorProps) {
  if (typingUsers.length === 0) {
    return <div className={styles.container} aria-hidden="true" />;
  }

  return (
    <div className={styles.container} role="status" aria-live="polite">
      <span className={styles.dots} aria-hidden="true">
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
      </span>
      <span>{formatTypingLabel(typingUsers)}</span>
    </div>
  );
});
