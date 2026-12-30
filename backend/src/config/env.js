import dotenv from "dotenv";

dotenv.config();

const parseOrigins = (raw) =>
  (raw || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri:
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/realtime_chat_app",
  jwtSecret: process.env.JWT_SECRET || "dev-only-change-in-production",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientOrigins: parseOrigins(process.env.CLIENT_ORIGIN),
};
