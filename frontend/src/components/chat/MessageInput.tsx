import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { ImagePlus, SendHorizontal, X } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES, LIMITS } from "@/constants/config";
import { prepareImageForUpload } from "@/utils/image";
import { validateMessage } from "@/utils/validation";
import type { SendMessageInput } from "@/types/chat";
import styles from "./MessageInput.module.css";

interface MessageInputProps {
  disabled?: boolean;
  placeholder?: string;
  onSendMessage: (payload: SendMessageInput) => Promise<boolean>;
  onTypingChange: (isTyping: boolean) => void;
}

export function MessageInput({
  disabled = false,
  placeholder = "Type a message",
  onSendMessage,
  onTypingChange,
}: MessageInputProps) {
  const [text, setText] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>("");
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isTypingRef = useRef(false);
  const typingTimerRef = useRef<number | null>(null);

  const clearTypingState = () => {
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingChange(false);
    }
  };

  useEffect(() => {
    return () => {
      clearTypingState();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const attachFile = async (file: File) => {
    setValidationError(null);
    setIsProcessingImage(true);
    try {
      const prepared = await prepareImageForUpload(file);
      setImageDataUrl(prepared);
      setImageName(file.name || "Image attachment");
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Could not process image."
      );
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      void attachFile(file);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void attachFile(file);
          return;
        }
      }
    }
  };

  const clearImage = () => {
    setImageDataUrl(null);
    setImageName("");
  };

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    setText(next);
    if (validationError) setValidationError(null);

    const hasContent = next.trim().length > 0;
    if (hasContent && !isTypingRef.current) {
      isTypingRef.current = true;
      onTypingChange(true);
    }

    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
    }

    if (hasContent) {
      typingTimerRef.current = window.setTimeout(() => {
        isTypingRef.current = false;
        onTypingChange(false);
      }, LIMITS.TYPING_IDLE_MS);
    } else {
      clearTypingState();
    }
  };

  const submitMessage = async () => {
    const error = validateMessage(text, Boolean(imageDataUrl));
    if (error) {
      setValidationError(error);
      return;
    }

    setIsSending(true);
    clearTypingState();
    const ok = await onSendMessage({
      content: text.trim(),
      imageUrl: imageDataUrl,
    });
    setIsSending(false);

    if (ok) {
      setText("");
      clearImage();
      setValidationError(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (
        !disabled &&
        !isSending &&
        !isProcessingImage &&
        (text.trim().length > 0 || Boolean(imageDataUrl))
      ) {
        void submitMessage();
      }
    }
  };

  const canSend =
    !disabled &&
    !isSending &&
    !isProcessingImage &&
    (text.trim().length > 0 || Boolean(imageDataUrl));

  return (
    <div className={styles.wrapper}>
      {imageDataUrl && (
        <div className={styles.previewBar}>
          <img
            src={imageDataUrl}
            alt="Selected attachment preview"
            className={styles.previewThumb}
          />
          <div className={styles.previewMeta}>
            <div className={styles.previewTitle}>{imageName}</div>
            <div className={styles.previewHint}>
              Ready to send · add an optional caption below
            </div>
          </div>
          <button
            type="button"
            className={styles.removePreviewBtn}
            onClick={clearImage}
            aria-label="Remove image attachment"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          onChange={handleFileChange}
          hidden
        />

        <button
          type="button"
          className={styles.attachBtn}
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isSending || isProcessingImage}
          title="Attach image (or paste from clipboard)"
          aria-label="Attach image"
        >
          <ImagePlus size={20} />
        </button>

        <label htmlFor="chat-message-input" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-message-input"
          rows={1}
          className={styles.textarea}
          placeholder={
            isProcessingImage
              ? "Optimizing image..."
              : imageDataUrl
                ? "Add a caption (optional)..."
                : placeholder
          }
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          disabled={disabled || isSending}
          maxLength={LIMITS.MESSAGE_MAX}
        />

        <button
          type="submit"
          className={styles.sendBtn}
          disabled={!canSend}
          aria-label="Send message"
        >
          <SendHorizontal size={19} />
        </button>
      </form>

      {validationError && (
        <p className={styles.validationMsg} role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}
