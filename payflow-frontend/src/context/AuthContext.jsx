import { createContext, useContext, useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("payflow_token");
    const savedUser = localStorage.getItem("payflow_user");
    console.log("[AuthContext] Initialization - token:", token, "savedUser:", savedUser);
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    console.log("[AuthContext] login requested for:", email);
    const res = await axiosClient.post("/Auth/login", { email, password });
    console.log("[AuthContext] login response raw data:", res.data);
    
    // Support both camelCase and PascalCase from backend JSON response
    const dataObj = res.data.data || res.data.Data;
    const token = dataObj?.token || dataObj?.Token;
    const fullName = dataObj?.fullName || dataObj?.FullName;
    const userEmail = dataObj?.email || dataObj?.Email;
    const roles = dataObj?.roles || dataObj?.Roles;

    console.log("[AuthContext] Parsed login payload:", { token, fullName, userEmail, roles });

    localStorage.setItem("payflow_token", token);
    localStorage.setItem("payflow_user", JSON.stringify({ fullName, email: userEmail, roles }));
    setUser({ fullName, email: userEmail, roles });

    return roles;
  };

  const register = async (payload) => {
    console.log("[AuthContext] register requested");
    const res = await axiosClient.post("/Auth/register", payload);
    console.log("[AuthContext] register response raw data:", res.data);
    
    // Support both camelCase and PascalCase from backend JSON response
    const dataObj = res.data.data || res.data.Data;
    const token = dataObj?.token || dataObj?.Token;
    const fullName = dataObj?.fullName || dataObj?.FullName;
    const email = dataObj?.email || dataObj?.Email;
    const roles = dataObj?.roles || dataObj?.Roles;

    console.log("[AuthContext] Parsed register payload:", { token, fullName, email, roles });

    localStorage.setItem("payflow_token", token);
    localStorage.setItem("payflow_user", JSON.stringify({ fullName, email, roles }));
    setUser({ fullName, email, roles });

    return roles;
  };

  const logout = () => {
    localStorage.removeItem("payflow_token");
    localStorage.removeItem("payflow_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);