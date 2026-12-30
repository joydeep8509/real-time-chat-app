import { Room } from "../models/Room.js";

const DEFAULT_ROOMS = [
  {
    name: "General",
    slug: "general",
    description: "Company-wide announcements and open conversation.",
    type: "group",
  },
  {
    name: "Engineering",
    slug: "engineering",
    description: "Architecture, code reviews, and technical discussions.",
    type: "group",
  },
  {
    name: "Random",
    slug: "random",
    description: "Off-topic banter, music, and weekend plans.",
    type: "group",
  },
];

export async function seedDefaultRooms() {
  for (const room of DEFAULT_ROOMS) {
    await Room.updateOne(
      { slug: room.slug },
      { $setOnInsert: room },
      { upsert: true }
    );
  }
}
