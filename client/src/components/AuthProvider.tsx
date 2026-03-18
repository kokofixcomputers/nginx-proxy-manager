import { createContext, useContext, useState, useEffect } from "react";
import { apiRequest } from "@/lib/queryClient";

interface AuthCtx {
  isLoggedIn: boolean;
  isLoading: boolean;
  username: string;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx>({
  isLoggedIn: false,
  isLoading: true,
  username: "",
  login: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [username, setUsername] = useState("");

  useEffect(() => {
    apiRequest("GET", "/api/auth/me")
      .then(r => r.json())
      .then(data => {
        setIsLoggedIn(data.logged_in);
        setUsername(data.username || "");
      })
      .catch(() => setIsLoggedIn(false))
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (u: string, p: string) => {
    const r = await apiRequest("POST", "/api/auth/login", { username: u, password: p });
    if (!r.ok) throw new Error("Invalid credentials");
    const data = await r.json();
    setIsLoggedIn(true);
    setUsername(data.username);
  };

  const logout = async () => {
    await apiRequest("POST", "/api/auth/logout");
    setIsLoggedIn(false);
    setUsername("");
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn, isLoading, username, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
