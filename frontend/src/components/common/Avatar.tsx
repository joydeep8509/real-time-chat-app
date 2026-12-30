import { memo } from "react";
import { getInitials } from "@/utils/avatar";
import styles from "./Avatar.module.css";

interface AvatarProps {
  name: string;
  color?: string;
  size?: "sm" | "md" | "lg";
  online?: boolean;
}

export const Avatar = memo(function Avatar({
  name,
  color = "#00a884",
  size = "md",
  online = false,
}: AvatarProps) {
  return (
    <span
      className={`${styles.avatar} ${styles[size]}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {getInitials(name)}
      {online && <span className={styles.statusDot} />}
    </span>
  );
});
