import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogOut, LayoutDashboard, ArrowLeftRight, History } from "lucide-react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!user) return null;

  return (
    <nav className="bg-primary text-white px-6 py-4 flex items-center justify-between">
      <Link to={user.roles.includes("Admin") ? "/admin" : "/dashboard"} className="text-xl font-bold">
        PayFlow
      </Link>

      <div className="flex items-center gap-6 text-sm">
        {!user.roles.includes("Admin") && (
          <>
            <Link to="/dashboard" className="flex items-center gap-1 hover:text-blue-200">
              <LayoutDashboard size={16} /> Dashboard
            </Link>
            <Link to="/transfer" className="flex items-center gap-1 hover:text-blue-200">
              <ArrowLeftRight size={16} /> Transfer
            </Link>
            <Link to="/history" className="flex items-center gap-1 hover:text-blue-200">
              <History size={16} /> History
            </Link>
          </>
        )}
        <span className="text-blue-200">{user.fullName}</span>
        <button onClick={handleLogout} className="flex items-center gap-1 hover:text-blue-200">
          <LogOut size={16} /> Logout
        </button>
      </div>
    </nav>
  );
}