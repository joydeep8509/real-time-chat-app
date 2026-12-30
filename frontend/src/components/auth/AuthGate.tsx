import { useState, type FormEvent } from "react";
import { MessageSquareText, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { LIMITS } from "@/constants/config";
import { validateUsername } from "@/utils/validation";
import styles from "./AuthGate.module.css";

type AuthMode = "guest" | "login" | "register";

export function AuthGate() {
  const { enterAsGuest, login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>("guest");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const usernameError = validateUsername(username);
    if (usernameError) {
      setError(usernameError);
      return;
    }

    if (mode !== "guest" && password.length < LIMITS.PASSWORD_MIN) {
      setError(`Password must be at least ${LIMITS.PASSWORD_MIN} characters.`);
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === "guest") {
        await enterAsGuest(username.trim());
      } else if (mode === "login") {
        await login(username.trim(), password);
      } else {
        await register(username.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-label="Sign in to PulseChat">
        <header className={styles.hero}>
          <div className={styles.brand}>
            <div className={styles.logoBadge}>
              <MessageSquareText size={22} />
            </div>
            <h1 className={styles.title}>PulseChat</h1>
          </div>
          <p className={styles.subtitle}>
            Join real-time rooms, share images, edit messages, and keep your
            chat history synced across devices.
          </p>
        </header>

        <div className={styles.tabs} role="tablist" aria-label="Access mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "guest"}
            className={`${styles.tab} ${mode === "guest" ? styles.tabActive : ""}`}
            onClick={() => handleModeChange("guest")}
          >
            Guest Mode
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`${styles.tab} ${mode === "login" ? styles.tabActive : ""}`}
            onClick={() => handleModeChange("login")}
          >
            Log In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`${styles.tab} ${mode === "register" ? styles.tabActive : ""}`}
            onClick={() => handleModeChange("register")}
          >
            Register
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label htmlFor="auth-username" className={styles.label}>
              Username
            </label>
            <input
              id="auth-username"
              className={styles.input}
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. joydeep_dev"
              autoComplete="username"
              maxLength={LIMITS.USERNAME_MAX}
              autoFocus
            />
          </div>

          {mode !== "guest" ? (
            <div className={styles.field}>
              <label htmlFor="auth-password" className={styles.label}>
                Password
              </label>
              <input
                id="auth-password"
                className={styles.input}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
              />
            </div>
          ) : (
            <p className={styles.hint}>
              Jump straight into chat rooms without a password. You can register
              later to reserve your username.
            </p>
          )}

          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={isSubmitting}
          >
            <span>
              {isSubmitting
                ? "Connecting..."
                : mode === "guest"
                  ? "Enter as Guest"
                  : mode === "login"
                    ? "Sign In"
                    : "Create Account"}
            </span>
            <ArrowRight size={17} />
          </button>
        </form>
      </section>
    </main>
  );
}
