import { LIMITS } from "@/constants/config";

export function validateUsername(raw: string): string | null {
  const value = raw.trim();
  if (value.length < LIMITS.USERNAME_MIN || value.length > LIMITS.USERNAME_MAX) {
    return `Username must be ${LIMITS.USERNAME_MIN}–${LIMITS.USERNAME_MAX} characters.`;
  }
  if (!/^[a-zA-Z0-9._\- ]+$/.test(value)) {
    return "Use letters, numbers, spaces, dots, hyphens, or underscores only.";
  }
  return null;
}

export function validateRoomName(raw: string): string | null {
  const value = raw.trim();
  if (
    value.length < LIMITS.ROOM_NAME_MIN ||
    value.length > LIMITS.ROOM_NAME_MAX
  ) {
    return `Room name must be ${LIMITS.ROOM_NAME_MIN}–${LIMITS.ROOM_NAME_MAX} characters.`;
  }
  return null;
}

export function validateMessage(raw: string, hasImage = false): string | null {
  const value = raw.trim();
  if (!value && !hasImage) return "Cannot send an empty message.";
  if (value.length > LIMITS.MESSAGE_MAX) {
    return `Message exceeds ${LIMITS.MESSAGE_MAX} characters.`;
  }
  return null;
}
