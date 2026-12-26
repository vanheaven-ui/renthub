"use client";

import {
  useState,
  useEffect,
  useContext,
  createContext,
  ReactNode,
  useRef,
} from "react";
import { useRouter } from "next/navigation";
import { getMe, logoutUser } from "@/lib/api";
import { User } from "@/types";
import { initSocket, socket } from "@/lib/socket";

// --- Interfaces ---

interface AuthContextType {
  user: User | null;
  login: (userData: User) => void;
  logout: () => Promise<void>;
}

// --- Context ---

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --- Provider Component ---

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  const handlingExpiry = useRef(false);

  // Shared session-clear logic — does NOT call the logout API (session is already dead)
  const clearSession = () => {
    localStorage.removeItem("user");
    setUser(null);
    router.push("/login");
  };

  // 1. Initial user loading and verification
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) return;

    const parsedUser = JSON.parse(storedUser);
    setUser(parsedUser);

    // Verify the session is still valid server-side
    getMe()
      .then((fresh) => setUser(fresh))
      .catch(() => {
        localStorage.removeItem("user");
        setUser(null);
        const publicPaths = ["/login", "/register"];
        if (!publicPaths.some((p) => window.location.pathname.startsWith(p))) {
          router.push("/login");
        }
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Listen for sessionExpired events fired by the axios interceptor
  useEffect(() => {
    const handleSessionExpired = () => {
      if (handlingExpiry.current) return;
      if (!localStorage.getItem("user")) return; // already logged out
      handlingExpiry.current = true;
      clearSession();
      setTimeout(() => { handlingExpiry.current = false; }, 3000);
    };

    window.addEventListener("sessionExpired", handleSessionExpired);
    return () => window.removeEventListener("sessionExpired", handleSessionExpired);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 3. SOCKET MANAGEMENT (Runs when 'user' state changes)
  useEffect(() => {
    // A. Initialize the socket only if a user is logged in
    if (user) {
      console.log("[SOCKET INIT] User detected. Attempting connection...");
      const s = initSocket(); // Connects the socket and starts the attempt

      // B. Define and attach connection listeners (for logging)
      const handleConnect = () => {
        console.log(`[SOCKET INIT] ✅ Connected as user ID ${user.id}:`, s.id);
      };
      const handleDisconnect = (reason: string) => {
        console.warn("[SOCKET INIT] ⚠️ Disconnected:", reason);
      };
      const handleError = (err: Error) => {
        console.error("[SOCKET INIT] ❌ Connection error:", err.message);
      };

      s.on("connect", handleConnect);
      s.on("disconnect", handleDisconnect);
      s.on("connect_error", handleError);

      // C. Cleanup function: runs on component unmount OR when 'user' changes
      return () => {
        console.log("[SOCKET INIT] Cleaning up socket listeners...");
        s.off("connect", handleConnect);
        s.off("disconnect", handleDisconnect);
        s.off("connect_error", handleError);
      };
    } else {
      // D. If user state is null (user logged out/session expired), disconnect the socket
      if (socket && socket.connected) {
        console.log(
          "[SOCKET INIT] User logged out/session invalid. Disconnecting socket."
        );
        socket.disconnect();
      }
    }

    // Note: The dependency array [user] ensures this effect runs after login, after initial load, and after logout.
  }, [user]);

  // --- Auth Functions ---

  const login = (userData: User) => {
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    try {
      await logoutUser();
    } catch {
      // ignored — clearSession always runs
    } finally {
      clearSession();
    }
  };

  // --- Render ---

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// --- Custom Hook ---

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
