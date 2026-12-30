# PulseChat — Real-Time Chat Application

Full-stack real-time chat application built with **Node.js (Express)**, **Socket.io**, **MongoDB (Mongoose)**, and **React 19 + Vite 8 (JavaScript)** with modular **CSS Modules** (no Next.js, no Tailwind CSS).

## Features
- **Authentication & Guest Mode**: Register or log in with username + password (JWT + bcrypt), or jump directly into chat using Guest Mode.
- **Multi-Room & 1-to-1 Messaging**: Create and switch between independent chat rooms (`General`, `Engineering`, and `Random` seeded automatically), plus click any online user to open a private 1-to-1 direct conversation.
- **Image Sharing & Lightbox**: Attach JPEG/PNG/WebP/GIF images (or paste directly from clipboard) with automatic client-side canvas compression, optional captions, lazy loading, and full-screen lightbox preview.
- **Real-Time Message Editing & Deletion**: Edit your own sent messages or image captions inline (`Enter` to save, `Esc` to cancel) with live `editMessage` / `messageEdited` sync, and delete your own messages in real time (`deleteMessage` / `messageDeleted`) with inline confirmation.
- **Live Typing Indicator**: Shows active typers in both the room header and an animated pill above the message input, with automatic timeout expiry if a user disconnects.
- **Online Users Presence**: Displays active users per room in real time with multi-tab deduplication and graceful disconnect cleanup.
- **Persistent Chat History**: Messages are stored in MongoDB (`User`, `Room`, and `Message` models) and loaded on room join with cursor-based "Load older messages" pagination.
- **Optimized & Responsive UI**: Modular component-based React 19 architecture (`React.memo`, `useDeferredValue`), `ErrorBoundary`, `100dvh` mobile-safe layout, slide-over drawers on tablet/mobile, and client + server validation.

## Tech Stack
- **Frontend**: React 19, Vite 8, JavaScript (`.js`/`.jsx`), CSS Modules, `socket.io-client`, `lucide-react`
- **Backend**: Node.js, Express, Socket.io, Mongoose, JWT, `bcryptjs`, `helmet`, `cors`
- **Database**: MongoDB (Atlas or local)

## Project Structure
```text
realtime-chat-app/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js
│   │   ├── controllers/     # authController.js, roomController.js
│   │   ├── middleware/      # auth.js, errorHandler.js
│   │   ├── models/          # User.js, Room.js, Message.js
│   │   ├── routes/          # authRoutes.js, roomRoutes.js
│   │   ├── services/        # presenceStore.js
│   │   ├── socket/          # chatSocket.js
│   │   ├── utils/           # validators.js, seedDefaultRooms.js
│   │   ├── app.js
│   │   └── index.js
│   ├── .env.example
│   ├── package.json
│   └── render.yaml
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── auth/        # AuthGate
    │   │   ├── chat/        # ChatLayout, ChatRoom, MessageList, MessageBubble, MessageInput, OnlineUsersList, TypingIndicator
    │   │   ├── common/      # Avatar, ConnectionBanner, ErrorBoundary, ImageLightbox
    │   │   └── sidebar/     # RoomSidebar, CreateRoomModal
    │   ├── constants/       # config.js
    │   ├── context/         # AuthContext.jsx
    │   ├── hooks/           # useRooms.js, useChatSocket.js
    │   ├── services/        # api.js, socket.js
    │   ├── styles/          # tokens.css, global.css
    │   ├── utils/           # avatar.js, formatTime.js, image.js, validation.js
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    ├── eslint.config.js
    ├── netlify.toml
    ├── package.json
    └── vite.config.js
```

## REST API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check |
| `POST` | `/api/auth/register` | Register a new user account |
| `POST` | `/api/auth/login` | Log in with username and password |
| `POST` | `/api/auth/guest` | Create or resume a guest session |
| `GET` | `/api/auth/me` | Get current authenticated user |
| `GET` | `/api/rooms` | List public rooms (and user's 1-to-1 rooms) |
| `POST` | `/api/rooms` | Create a new group room |
| `POST` | `/api/rooms/direct` | Get or create a 1-to-1 direct room |
| `GET` | `/api/rooms/:roomId/messages` | Paginated message history (`?limit=50&before=<isoDate>`) |
| `PATCH` | `/api/rooms/:roomId/messages/:messageId` | Edit your own message |
| `DELETE` | `/api/rooms/:roomId/messages/:messageId` | Delete your own message |

## Socket.io Events
| Event | Direction | Purpose |
| :--- | :--- | :--- |
| `joinRoom` | Client → Server | Join a room, update presence, return recent history via ack |
| `chatMessage` | Client ↔ Server | Persist text/image message in MongoDB and broadcast to room |
| `editMessage` | Client → Server | Edit your own message/caption and broadcast `messageEdited` |
| `messageEdited` | Server → Client | Sync edited message across all users in the room |
| `deleteMessage` | Client → Server | Delete your own message and broadcast `messageDeleted` |
| `messageDeleted` | Server → Client | Remove deleted message across all users in the room |
| `typing` | Client ↔ Server | Broadcast typing indicator status to other room members |
| `onlineUsers` | Server → Client | Broadcast deduplicated active user list for the room |
| `roomCreated` | Server → Client | Notify connected clients when a new group room is created |

## Local Setup (using `pnpm`)

### Prerequisites
- Node.js >= 20
- `pnpm` (`corepack enable && corepack prepare pnpm@latest --activate`)
- MongoDB Atlas URI or a local MongoDB instance

### 1. Start the Backend
```bash
cd backend
cp .env.example .env
# Edit .env and add your MONGODB_URI and JWT_SECRET
pnpm install
pnpm dev
```
Backend runs on `http://localhost:5000`.

### 2. Start the Frontend
```bash
cd frontend
cp .env.example .env
pnpm install
pnpm dev
```
Frontend runs on `http://localhost:5173`.

### Production Build Check (Frontend)
```bash
cd frontend
pnpm build
pnpm preview
```

## Environment Variables

### `backend/.env`
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/realtime_chat_app?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-strong-random-secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

### `frontend/.env`
```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

## Deployment Notes
- **Frontend (Netlify / Vercel)**: Deploy `frontend/` with build command `pnpm build` and publish directory `dist`. Set `VITE_API_URL` and `VITE_SOCKET_URL` to your deployed backend URL. `netlify.toml` is already configured for SPA routing.
- **Backend (Render / Railway)**: Socket.io requires persistent WebSocket connections, so deploy `backend/` on a stateful Node host like **Render** (using `render.yaml`) or **Railway** rather than stateless serverless functions. Set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN` (your deployed frontend URL).