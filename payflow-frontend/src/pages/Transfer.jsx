import { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import { ArrowRight, Loader2, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";

export default function Transfer() {
  const [accounts, setAccounts] = useState([]);
  const [fromAccountId, setFromAccountId] = useState("");
  const [toAccountNumber, setToAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  // Confirmation Flow State
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [recipientInfo, setRecipientInfo] = useState(null);

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        console.log("[Transfer] Fetching user accounts...");
        const res = await axiosClient.get("/Accounts/my");
        console.log("[Transfer] Accounts response received:", res.status, res.data);
        const data = res.data.data || res.data.Data || [];
        setAccounts(data);
      } catch (err) {
        console.error("[Transfer] Error fetching accounts:", err);
        setError("Failed to load your accounts.");
      } finally {
        setLoadingAccounts(false);
      }
    };
    fetchAccounts();
  }, []);

  const handleInitiateTransfer = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(null);
    setLoading(true);

    try {
      console.log(`[Transfer] Looking up recipient account number: ${toAccountNumber}`);
      // 1. Resolve Account Number to ID
      const lookupRes = await axiosClient.get(`/Accounts/lookup/${toAccountNumber}`);
      console.log("[Transfer] Lookup response:", lookupRes.status, lookupRes.data);
      
      const resolvedToAccountId = lookupRes.data.data ?? lookupRes.data.Data;
      if (!resolvedToAccountId) {
        throw new Error("Could not resolve recipient account ID.");
      }

      // Check self-transfer
      if (parseInt(fromAccountId) === resolvedToAccountId) {
        setError("Cannot transfer to your own selected account this way — choose a different recipient.");
        setLoading(false);
        return;
      }

      // 2. Fetch Recipient Public Info
      console.log(`[Transfer] Fetching public info for account ID: ${resolvedToAccountId}`);
      const infoRes = await axiosClient.get(`/Accounts/${resolvedToAccountId}/public-info`);
      console.log("[Transfer] Public info response:", infoRes.status, infoRes.data);
      
      const recipientData = infoRes.data.data ?? infoRes.data.Data;
      if (!recipientData) {
        throw new Error("Could not retrieve recipient information.");
      }

      // 3. Save info and show confirmation screen
      setRecipientInfo({
        id: resolvedToAccountId,
        accountNumber: recipientData.accountNumber ?? recipientData.AccountNumber,
        ownerName: recipientData.ownerName ?? recipientData.OwnerName,
      });
      setShowConfirmation(true);
    } catch (err) {
      console.error("[Transfer] Initialization failed:", err);
      setError(
        err.response?.data?.message || 
        err.response?.data?.Message || 
        "Failed to look up the recipient. Please verify the account number."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmTransfer = async () => {
    if (!recipientInfo) return;
    setError("");
    setLoading(true);

    try {
      const payload = {
        fromAccountId: parseInt(fromAccountId),
        toAccountId: recipientInfo.id,
        amount: parseFloat(amount),
        description,
      };
      console.log("[Transfer] Sending confirmed transfer request with payload:", payload);

      const res = await axiosClient.post("/Transactions/transfer", payload);
      console.log("[Transfer] Transfer response:", res.status, res.data);

      const responseData = res.data.data || res.data.Data;
      setSuccess(responseData);
      setAmount("");
      setDescription("");
      setToAccountNumber("");
      setShowConfirmation(false);
      setRecipientInfo(null);

      // Refresh account balances after successful transfer
      const refreshed = await axiosClient.get("/Accounts/my");
      const refData = refreshed.data.data || refreshed.data.Data || [];
      setAccounts(refData);
    } catch (err) {
      console.error("[Transfer] Confirmed transfer failed:", err);
      setError(
        err.response?.data?.message || 
        err.response?.data?.Message || 
        "Transfer failed. Please check your balance and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancelConfirmation = () => {
    setShowConfirmation(false);
    setRecipientInfo(null);
  };

  if (loadingAccounts) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  const selectedFromAccount = accounts.find(
    (acc) => (acc.id ?? acc.Id) === parseInt(fromAccountId)
  );

  return (
    <div className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Transfer Funds</h1>
      <p className="text-gray-500 mb-6">Move money to any account securely</p>

      {error && (
        <div className="bg-red-50 text-danger text-sm p-3 rounded-lg mb-4 flex items-center gap-2">
          <AlertTriangle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-50 text-accent text-sm p-4 rounded-lg mb-4 flex items-start gap-2">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-accent" />
          <div>
            <p className="font-semibold text-gray-900">Transfer successful!</p>
            <p className="text-gray-600 mt-0.5">
              Reference Number: <span className="font-mono font-medium">{success.referenceNumber || success.ReferenceNumber}</span>
            </p>
          </div>
        </div>
      )}

      {accounts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-8 text-center text-gray-500">
          You need at least one active account to make a transfer.
        </div>
      ) : showConfirmation ? (
        /* CONFIRMATION SCREEN */
        <div className="bg-white rounded-xl shadow-md p-6 border-t-4 border-primary space-y-6">
          <div className="flex items-center gap-2 text-primary font-semibold">
            <ShieldCheck size={24} />
            <h2 className="text-lg">Confirm Recipient & Details</h2>
          </div>

          <div className="space-y-4 bg-gray-50 p-4 rounded-lg border border-gray-100">
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-200">
              <span className="text-sm text-gray-500 font-medium">From Account</span>
              <span className="text-sm text-gray-900 col-span-2 font-medium">
                {selectedFromAccount?.accountNumber ?? selectedFromAccount?.AccountNumber} ({selectedFromAccount?.type ?? selectedFromAccount?.Type})
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-200">
              <span className="text-sm text-gray-500 font-medium">Recipient Name</span>
              <span className="text-sm text-gray-900 col-span-2 font-bold text-primary">
                {recipientInfo?.ownerName}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-200">
              <span className="text-sm text-gray-500 font-medium">Recipient Account</span>
              <span className="text-sm text-gray-900 col-span-2 font-mono font-medium">
                {recipientInfo?.accountNumber}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-200">
              <span className="text-sm text-gray-500 font-medium">Amount</span>
              <span className="text-lg font-bold text-gray-900 col-span-2">
                {parseFloat(amount).toLocaleString("en-US", { style: "currency", currency: "USD" })}
              </span>
            </div>

            {description && (
              <div className="grid grid-cols-3 gap-2 py-1">
                <span className="text-sm text-gray-500 font-medium">Description</span>
                <span className="text-sm text-gray-900 col-span-2 italic">
                  {description}
                </span>
              </div>
            )}
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleCancelConfirmation}
              disabled={loading}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-lg font-medium transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmTransfer}
              disabled={loading}
              className="flex-1 bg-primary text-white py-2.5 rounded-lg font-medium hover:bg-blue-900 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Processing...
                </>
              ) : (
                "Confirm & Send"
              )}
            </button>
          </div>
        </div>
      ) : (
        /* TRANSFER FORM */
        <form onSubmit={handleInitiateTransfer} className="bg-white rounded-xl shadow-md p-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700">From Account</label>
            <select
              value={fromAccountId}
              onChange={(e) => setFromAccountId(e.target.value)}
              required
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Select account</option>
              {accounts.map((acc) => {
                const accId = acc.id ?? acc.Id;
                const accNum = acc.accountNumber ?? acc.AccountNumber;
                const accType = acc.type ?? acc.Type;
                const accBal = acc.balance ?? acc.Balance ?? 0;
                return (
                  <option key={accId} value={accId}>
                    {accNum} — {accType} (
                    {accBal.toLocaleString("en-US", { style: "currency", currency: "USD" })})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex justify-center text-gray-400">
            <ArrowRight size={20} />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">To Account Number</label>
            <input
              type="text"
              value={toAccountNumber}
              onChange={(e) => setToAccountNumber(e.target.value)}
              required
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Enter recipient's 10-digit account number"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Amount</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Description (optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="e.g. Rent payment"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white py-2.5 rounded-lg font-medium hover:bg-blue-900 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                Checking recipient...
              </>
            ) : (
              "Send Transfer"
            )}
          </button>
        </form>
      )}
    </div>
  );
}