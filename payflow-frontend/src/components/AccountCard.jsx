import { useState } from "react";
import { CreditCard, Landmark, FileDown, Loader2, Eye, EyeOff } from "lucide-react";
import axiosClient from "../api/axiosClient";

export default function AccountCard({ account }) {
  const [showBalance, setShowBalance] = useState(true);
  const [showDateModal, setShowDateModal] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  if (!account) return null;

  // Casing-resilient property extraction
  const id = account.id ?? account.Id;
  const type = account.type ?? account.Type ?? "Current";
  const status = account.status ?? account.Status ?? "Active";
  const balance = account.balance ?? account.Balance ?? 0;
  const accountNumber = account.accountNumber ?? account.AccountNumber ?? "**********";

  const isSavings = type.toLowerCase() === "savings";
  const isActive = status.toLowerCase() === "active";

  const handleDownload = async () => {
    if (!fromDate || !toDate) {
      setError("Please select both dates.");
      return;
    }
    setError("");
    setDownloading(true);
    try {
      console.log(`[AccountCard] Fetching statement PDF for account: ${id}`, { fromDate, toDate });
      const res = await axiosClient.get(`/Accounts/${id}/statement`, {
        params: { fromDate, toDate },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `Statement_${accountNumber}_${fromDate}_to_${toDate}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setShowDateModal(false);
      setFromDate("");
      setToDate("");
    } catch (err) {
      console.error("[AccountCard] Statement download failed:", err);
      setError("Failed to generate statement. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-primary hover:shadow-lg transition relative">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-gray-500">
          {isSavings ? <Landmark size={18} className="text-primary" /> : <CreditCard size={18} className="text-primary" />}
          <span className="text-sm font-medium">{type} Account</span>
        </div>
        <span
          className={`text-xs px-2 py-1 rounded-full font-medium ${
            isActive
              ? "bg-green-100 text-accent"
              : "bg-red-100 text-danger"
          }`}
        >
          {status}
        </span>
      </div>

      <div className="flex items-center justify-between mb-2">
        <p className="text-3xl font-bold text-gray-900">
          {showBalance
            ? balance.toLocaleString("en-US", { style: "currency", currency: "USD" })
            : "$ ••••.••"}
        </p>
        <button
          onClick={() => setShowBalance(!showBalance)}
          className="text-gray-400 hover:text-gray-600 transition p-1"
          title={showBalance ? "Hide Balance" : "Show Balance"}
        >
          {showBalance ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>

      <p className="text-sm text-gray-400 mt-2 tracking-wide font-mono">
        Account No: {accountNumber}
      </p>

      <button
        onClick={() => setShowDateModal(true)}
        className="mt-4 flex items-center gap-1.5 text-sm text-primary font-medium hover:underline"
      >
        <FileDown size={16} />
        Download Statement
      </button>

      {showDateModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-sm">
            <h3 className="font-semibold text-gray-900 mb-4">Select Statement Period</h3>

            {error && (
              <div className="bg-red-50 text-danger text-xs p-2 rounded-lg mb-3">{error}</div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-600">From</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">To</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-5">
              <button
                onClick={() => setShowDateModal(false)}
                className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="flex-1 bg-primary text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-900 disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {downloading ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}
                {downloading ? "Generating..." : "Download"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}