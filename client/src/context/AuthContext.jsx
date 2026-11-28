
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api, { clearCsrfToken } from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore logged-in user when the app loads
  useEffect(() => {
    if (import.meta.env.VITE_PUBLIC_PORTFOLIO_MODE === "true") {
      setLoading(false);
      return;
    }

    const restoreSession = async () => {
      try {
        const response = await api.get("/auth/me");

        setUser(response.data?.data?.user || null);
      } catch (error) {
        if (error.response?.status === 401) {
          setUser(null);
        } else {
          console.error("Session restoration failed:", error);
        }
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Login
  const login = async ({ identifier, password, role }) => {
    if (import.meta.env.VITE_PUBLIC_PORTFOLIO_MODE === "true") {
      throw new Error("Sign-in is disabled on the public portfolio demo.");
    }

    const response = await api.post("/auth/login", {
      identifier,
      password,
      role,
    });

    const data = response.data.data;

    setUser(data.user);

    return data;
  };

  // Logout
  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
      clearCsrfToken();
    }
  };

  // Update user information in context
  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    logout,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};
