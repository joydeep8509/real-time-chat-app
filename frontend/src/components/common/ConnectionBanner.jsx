import { memo } from "react";
import { WifiOff, Loader2 } from "lucide-react";
import styles from "./ConnectionBanner.module.css";

export const ConnectionBanner = memo(function ConnectionBanner({
  state,
  error,
}) {
  if (state === "connected" && !error) return null;

  const isConnecting = state === "connecting";

  return (
    <div
      className={`${styles.banner} ${
        isConnecting ? styles.connecting : styles.disconnected
      }`}
      role="status"
      aria-live="polite"
    >
      {isConnecting ? <Loader2 size={15} /> : <WifiOff size={15} />}
      <span>
        {error
          ? error
          : isConnecting
            ? "Connecting to chat server..."
            : "Disconnected. Attempting to reconnect..."}
      </span>
    </div>
  );
});
