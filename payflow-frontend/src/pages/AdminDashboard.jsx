import { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { Loader2, Wallet, Users, TrendingUp, AlertTriangle } from "lucide-react";

const COLORS = ["#1e3a8a", "#059669", "#dc2626"];

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await axiosClient.get("/Dashboard/summary");
        setSummary(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl mx-auto p-8">
        <div className="bg-red-50 text-danger text-sm p-4 rounded-lg">{error}</div>
      </div>
    );
  }

  const formatCurrency = (val) =>
    val.toLocaleString("en-US", { style: "currency", currency: "USD" });

  const chartData = summary.lastSevenDaysVolume.map((d) => ({
    date: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    volume: d.totalVolume,
    count: d.transactionCount,
  }));

  const pieData = summary.transactionTypeBreakdown.map((t) => ({
    name: t.type,
    value: t.totalAmount,
  }));

  return (
    <div className="max-w-6xl mx-auto p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Admin Dashboard</h1>
      <p className="text-gray-500 mb-6">Bank-wide overview and activity monitoring</p>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <SummaryCard
          icon={<Wallet size={20} />}
          label="Total Bank Balance"
          value={formatCurrency(summary.totalBankBalance)}
        />
        <SummaryCard
          icon={<Users size={20} />}
          label="Active Accounts"
          value={summary.totalActiveAccounts}
        />
        <SummaryCard
          icon={<TrendingUp size={20} />}
          label="Today's Transactions"
          value={summary.todayTransactionCount}
        />
        <SummaryCard
          icon={<AlertTriangle size={20} />}
          label="Flagged (7 days)"
          value={summary.flaggedTransactions.length}
          alert={summary.flaggedTransactions.length > 0}
        />
      </div>

      {/* Today's breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <MiniStat label="Deposits Today" value={formatCurrency(summary.todayDepositTotal)} color="text-accent" />
        <MiniStat label="Withdrawals Today" value={formatCurrency(summary.todayWithdrawalTotal)} color="text-danger" />
        <MiniStat label="Transfers Today" value={formatCurrency(summary.todayTransferTotal)} color="text-primary" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Last 7 Days Volume</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Bar dataKey="volume" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Transaction Type Breakdown</h2>
          {pieData.length === 0 ? (
            <div className="flex items-center justify-center h-[250px] text-gray-400 text-sm">
              No transaction data yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={(entry) => entry.name}
                >
                  {pieData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Flagged transactions */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
          <AlertTriangle size={16} className="text-danger" />
          <h2 className="text-sm font-semibold text-gray-700">Flagged High-Value Transactions (Last 7 Days)</h2>
        </div>
        {summary.flaggedTransactions.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-sm">No flagged transactions.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-left">
              <tr>
                <th className="px-6 py-3">Reference</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {summary.flaggedTransactions.map((tx) => (
                <tr key={tx.referenceNumber} className="border-t border-gray-100">
                  <td className="px-6 py-3 text-gray-500">{tx.referenceNumber}</td>
                  <td className="px-6 py-3">{tx.type}</td>
                  <td className="px-6 py-3 text-gray-500">
                    {new Date(tx.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-3 text-right font-medium text-danger">
                    {formatCurrency(tx.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ icon, label, value, alert }) {
  return (
    <div className="bg-white rounded-xl shadow-md p-5">
      <div className={`flex items-center gap-2 mb-2 ${alert ? "text-danger" : "text-gray-400"}`}>
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div className="bg-white rounded-xl shadow-md p-5">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
}