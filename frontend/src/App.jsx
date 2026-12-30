import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { AuthGate } from "@/components/auth/AuthGate";
import { ChatLayout } from "@/components/chat/ChatLayout";

function AppShell() {
  const { user, isHydrating } = useAuth();

  if (isHydrating) {
    return (
      <div
        style={{
          height: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#54656f",
          fontSize: "0.95rem",
        }}
      >
        Restoring session...
      </div>
    );
  }

  return user ? <ChatLayout /> : <AuthGate />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
