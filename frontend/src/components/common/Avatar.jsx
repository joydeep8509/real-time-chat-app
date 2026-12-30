import { memo } from "react";
import { getInitials } from "@/utils/avatar";
import styles from "./Avatar.module.css";

export const Avatar = memo(function Avatar({
  name,
  color = "#00a884",
  size = "md",
  online = false,
}) {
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
