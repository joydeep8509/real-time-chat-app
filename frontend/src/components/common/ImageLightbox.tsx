import { memo, useEffect } from "react";
import { X } from "lucide-react";
import styles from "./ImageLightbox.module.css";

interface ImageLightboxProps {
  src: string;
  caption?: string;
  onClose: () => void;
}

export const ImageLightbox = memo(function ImageLightbox({
  src,
  caption,
  onClose,
}: ImageLightboxProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        className={styles.closeBtn}
        onClick={onClose}
        aria-label="Close image preview"
      >
        <X size={22} />
      </button>
      <img src={src} alt={caption || "Shared chat image"} className={styles.img} />
      {caption && <p className={styles.caption}>{caption}</p>}
    </div>
  );
});
