import { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";
import { Loader2, ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Filter, AlertTriangle } from "lucide-react";

export default function TransactionHistory() {
  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [type, setType] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");

  // Pagination
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        console.log("[TransactionHistory] Fetching user accounts...");
        const res = await axiosClient.get("/Accounts/my");
        console.log("[TransactionHistory] Accounts response:", res.status, res.data);
        const data = res.data.data || res.data.Data || [];
        setAccounts(data);
        if (data.length > 0) {
          const firstId = data[0].id ?? data[0].Id;
          setSelectedAccountId(firstId.toString());
        }
      } catch (err) {
        console.error("[TransactionHistory] Failed to load accounts:", err);
        setError("Failed to load accounts.");
      } finally {
        setLoadingAccounts(false);
      }
    };
    fetchAccounts();
  }, []);

  useEffect(() => {
    if (!selectedAccountId) return;
    fetchTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccountId, pageNumber]);

  const fetchTransactions = async () => {
    setLoading(true);
    setError("");
    try {
      const params = { pageNumber, pageSize };
      if (type) params.type = type;
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;
      if (minAmount) params.minAmount = minAmount;
      if (maxAmount) params.maxAmount = maxAmount;

      console.log(`[TransactionHistory] Fetching transactions for account: ${selectedAccountId}`, params);
      const res = await axiosClient.get(`/Transactions/account/${selectedAccountId}`, { params });
      console.log("[TransactionHistory] Transactions response:", res.status, res.data);

      const dataObj = res.data.data || res.data.Data || {};
      const items = dataObj.items || dataObj.Items || [];
      const pages = dataObj.totalPages || dataObj.TotalPages || 1;

      setTransactions(items);
      setTotalPages(pages);
    } catch (err) {
      console.error("[TransactionHistory] Failed to load transactions:", err);
      setError(err.response?.data?.message || err.response?.data?.Message || "Failed to load transactions.");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilters = () => {
    setPageNumber(1);
    fetchTransactions();
  };

  const handleClearFilters = () => {
    setType("");
    setFromDate("");
    setToDate("");
    setMinAmount("");
    setMaxAmount("");
    setPageNumber(1);
  };

  const getIcon = (txType) => {
    if (txType === "Deposit") return <ArrowDownLeft className="text-accent" size={18} />;
    if (txType === "Withdrawal") return <ArrowUpRight className="text-danger" size={18} />;
    return <ArrowLeftRight className="text-primary" size={18} />;
  };

  if (loadingAccounts) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Transaction History</h1>
      <p className="text-gray-500 mb-6">View and filter your account activity</p>

      {/* Account selector */}
      <div className="mb-4">
        <label className="text-sm font-medium text-gray-700">Account</label>
        <select
          value={selectedAccountId}
          onChange={(e) => {
            setSelectedAccountId(e.target.value);
            setPageNumber(1);
          }}
          className="mt-1 w-full max-w-md border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {accounts.map((acc) => {
            const accId = acc.id ?? acc.Id;
            const accNum = acc.accountNumber ?? acc.AccountNumber;
            const accType = acc.type ?? acc.Type;
            return (
              <option key={accId} value={accId}>
                {accNum} — {accType}
              </option>
            );
          })}
        </select>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md p-4 mb-6">
        <div className="flex items-center gap-2 text-gray-500 mb-3">
          <Filter size={16} />
          <span className="text-sm font-medium">Filters</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">All Types</option>
            <option value="Deposit">Deposit</option>
            <option value="Withdrawal">Withdrawal</option>
            <option value="Transfer">Transfer</option>
          </select>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="number"
            placeholder="Min amount"
            value={minAmount}
            onChange={(e) => setMinAmount(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="number"
            placeholder="Max amount"
            value={maxAmount}
            onChange={(e) => setMaxAmount(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div className="flex gap-2 mt-3">
          <button
            onClick={handleApplyFilters}
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-900 transition"
          >
            Apply Filters
          </button>
          <button
            onClick={handleClearFilters}
            className="bg-gray-100 text-gray-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition"
          >
            Clear
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-danger text-sm p-3 rounded-lg mb-4 flex items-center gap-2">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Transactions table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="animate-spin text-primary" size={28} />
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-16 text-gray-500">No transactions found.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-left">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => {
                const txId = tx.id ?? tx.Id;
                const txType = tx.type ?? tx.Type;
                const txRef = tx.referenceNumber ?? tx.ReferenceNumber;
                const txFromAcc = tx.fromAccountNumber ?? tx.FromAccountNumber;
                const txToAcc = tx.toAccountNumber ?? tx.ToAccountNumber;
                const txDesc = tx.description ?? tx.Description;
                const txDate = tx.createdAt ?? tx.CreatedAt;
                const txAmount = tx.amount ?? tx.Amount ?? 0;

                const currentAccount = accounts.find((a) => (a.id ?? a.Id).toString() === selectedAccountId);
                const currentAccNum = currentAccount?.accountNumber ?? currentAccount?.AccountNumber;

                const isCredit = txType === "Deposit" || (txType === "Transfer" && txToAcc === currentAccNum);

                return (
                  <tr key={txId} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {getIcon(txType)}
                        <span>{txType}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{txRef}</td>
                    <td className="px-4 py-3 text-gray-500 font-mono">
                      {txType === "Transfer"
                        ? `${txFromAcc} → ${txToAcc}`
                        : txDesc || "-"}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(txDate).toLocaleDateString()}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-medium ${
                        isCredit ? "text-accent" : "text-danger"
                      }`}
                    >
                      {isCredit ? "+" : "-"}
                      {txAmount.toLocaleString("en-US", { style: "currency", currency: "USD" })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button
            disabled={pageNumber === 1}
            onClick={() => setPageNumber((p) => p - 1)}
            className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500 font-medium">
            Page {pageNumber} of {totalPages}
          </span>
          <button
            disabled={pageNumber === totalPages}
            onClick={() => setPageNumber((p) => p + 1)}
            className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}