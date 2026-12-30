import http from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { seedDefaultRooms } from "./utils/seedDefaultRooms.js";
import { registerChatSocket } from "./socket/chatSocket.js";

async function bootstrap() {
  await connectDatabase();
  await seedDefaultRooms();

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: env.clientOrigins,
      methods: ["GET", "POST", "PATCH", "DELETE"],
      credentials: true,
    },
    maxHttpBufferSize: 5e6, // 5 MB for compressed image attachments
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  app.set("io", io);
  registerChatSocket(io);

  server.listen(env.port, () => {
    console.log(`[server] Listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}. Shutting down gracefully...`);
    io.close();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

bootstrap().catch((err) => {
  console.error("[server] Fatal startup error:", err);
  process.exit(1);
});
