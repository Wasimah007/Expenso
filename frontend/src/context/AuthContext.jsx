import { createContext, useContext, useState, useEffect } from "react";
import api from "../utils/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("expenso_user");
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("expenso_token"));

  useEffect(() => {
    if (token) {
      api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    }
  }, [token]);

  const login = async (email, password) => {
    const response = await api.post("/auth/login/", { email, password });
    const { access, user: userData } = response.data;
    setToken(access);
    setUser(userData);
    localStorage.setItem("expenso_token", access);
    localStorage.setItem("expenso_user", JSON.stringify(userData));
    api.defaults.headers.common["Authorization"] = `Bearer ${access}`;
    return userData;
  };

  const loginWithMicrosoft = () => {
    // Redirect to backend Azure AD OAuth endpoint
    window.location.href = `${import.meta.env.VITE_API_URL}/auth/azure/login/`;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("expenso_token");
    localStorage.removeItem("expenso_user");
    delete api.defaults.headers.common["Authorization"];
  };

  return (
    <AuthContext.Provider value={{ user, token, login, loginWithMicrosoft, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
