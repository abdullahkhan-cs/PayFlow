import { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";
import AccountCard from "../components/AccountCard";
import { useAuth } from "../context/AuthContext";
import { Loader2, Wallet } from "lucide-react";

export default function Dashboard() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAccounts = async () => {
      console.log("[Dashboard] useEffect triggered, fetchAccounts called");
      const currentToken = localStorage.getItem("payflow_token");
      console.log("[Dashboard] Token from localStorage during fetch:", currentToken);
      try {
        console.log("[Dashboard] Sending GET request to /Accounts/my");
        const res = await axiosClient.get("/Accounts/my");
        console.log("[Dashboard] Response received:", res.status, res.data);
        if (res.data && res.data.success) {
          setAccounts(res.data.data || []);
          console.log("[Dashboard] Accounts state updated:", res.data.data);
        } else {
          console.warn("[Dashboard] Success field is false or response shape unexpected:", res.data);
          setError("Failed to load accounts. Unexpected response format.");
        }
      } catch (err) {
        console.error("[Dashboard] Error fetching accounts:", err);
        setError("Failed to load accounts. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchAccounts();
  }, []);

  const totalBalance = accounts.reduce((sum, acc) => sum + (acc.balance ?? acc.Balance ?? 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">
        Welcome back, {user?.fullName?.split(" ")[0]}
      </h1>
      <p className="text-gray-500 mb-6">Here's an overview of your accounts</p>

      {error && (
        <div className="bg-red-50 text-danger text-sm p-3 rounded-lg mb-6">{error}</div>
      )}

      {/* Total balance summary card - only shown when user has multiple accounts */}
      {accounts.length > 1 && (
        <div className="bg-primary text-white rounded-xl p-6 mb-8 flex items-center justify-between">
          <div>
            <p className="text-blue-200 text-sm mb-1">Total Balance</p>
            <p className="text-3xl font-bold">
              {totalBalance.toLocaleString("en-US", { style: "currency", currency: "USD" })}
            </p>
          </div>
          <Wallet size={40} className="text-blue-300" />
        </div>
      )}

      {/* Account cards */}
      {accounts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-8 text-center text-gray-500">
          You don't have any accounts yet. Visit a branch or contact support to open one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {accounts.map((account) => (
            <AccountCard key={account.id} account={account} />
          ))}
        </div>
      )}
    </div>
  );
}