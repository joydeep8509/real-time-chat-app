import mongoose from "mongoose";

export const LIMITS = {
  USERNAME_MIN: 2,
  USERNAME_MAX: 30,
  PASSWORD_MIN: 6,
  ROOM_NAME_MIN: 2,
  ROOM_NAME_MAX: 50,
  ROOM_DESC_MAX: 160,
  MESSAGE_MAX: 2000,
  IMAGE_DATA_URL_MAX_CHARS: 2_200_000, // ~1.6 MB base64 cap after client compression
};

const SAFE_IMAGE_DATA_URL = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function sanitizeText(value) {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").trim();
}

export function validateUsername(raw) {
  const username = sanitizeText(raw);
  if (
    username.length < LIMITS.USERNAME_MIN ||
    username.length > LIMITS.USERNAME_MAX
  ) {
    return {
      ok: false,
      error: `Username must be between ${LIMITS.USERNAME_MIN} and ${LIMITS.USERNAME_MAX} characters.`,
    };
  }
  if (!/^[a-zA-Z0-9._\- ]+$/.test(username)) {
    return {
      ok: false,
      error:
        "Username may only contain letters, numbers, spaces, dots, hyphens, and underscores.",
    };
  }
  return { ok: true, value: username };
}

export function validateRoomName(raw) {
  const name = sanitizeText(raw);
  if (name.length < LIMITS.ROOM_NAME_MIN || name.length > LIMITS.ROOM_NAME_MAX) {
    return {
      ok: false,
      error: `Room name must be between ${LIMITS.ROOM_NAME_MIN} and ${LIMITS.ROOM_NAME_MAX} characters.`,
    };
  }
  return { ok: true, value: name };
}

export function validateImageUrl(raw) {
  if (raw == null || raw === "") {
    return { ok: true, value: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "Invalid image payload." };
  }
  const trimmed = raw.trim();
  if (trimmed.length > LIMITS.IMAGE_DATA_URL_MAX_CHARS) {
    return {
      ok: false,
      error: "Image is too large. Please choose an image under 1.5 MB.",
    };
  }
  if (SAFE_IMAGE_DATA_URL.test(trimmed)) {
    return { ok: true, value: trimmed };
  }
  return {
    ok: false,
    error: "Only JPEG, PNG, WebP, and GIF images are supported.",
  };
}

export function validateMessagePayload(rawContent, rawImageUrl) {
  const content = sanitizeText(rawContent);
  const imageCheck = validateImageUrl(rawImageUrl);
  if (!imageCheck.ok) {
    return imageCheck;
  }

  if (!content && !imageCheck.value) {
    return { ok: false, error: "Message cannot be empty." };
  }
  if (content.length > LIMITS.MESSAGE_MAX) {
    return {
      ok: false,
      error: `Message cannot exceed ${LIMITS.MESSAGE_MAX} characters.`,
    };
  }

  return {
    ok: true,
    value: {
      content,
      imageUrl: imageCheck.value,
      type: imageCheck.value ? "image" : "text",
    },
  };
}

export function validateEditedContent(rawContent, hasImage) {
  const content = sanitizeText(rawContent);
  if (!hasImage && !content) {
    return { ok: false, error: "Message cannot be empty." };
  }
  if (content.length > LIMITS.MESSAGE_MAX) {
    return {
      ok: false,
      error: `Message cannot exceed ${LIMITS.MESSAGE_MAX} characters.`,
    };
  }
  return { ok: true, value: content };
}

export function toSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildDirectKey(userIdA, userIdB) {
  return [String(userIdA), String(userIdB)].sort().join(":");
}

export function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}
