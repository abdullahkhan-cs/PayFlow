using PayFlow.Domain.Enums;

namespace PayFlow.Domain.Entities;

public class Transaction
{
    public int Id { get; set; }
    public string ReferenceNumber { get; set; } = string.Empty;
    public TransactionType Type { get; set; }
    public TransactionStatus Status { get; set; } = TransactionStatus.Pending;
    public decimal Amount { get; set; }
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // For Deposit/Withdrawal: only ToAccount or only FromAccount is set
    // For Transfer: both are set
    public int? FromAccountId { get; set; }
    public Account? FromAccount { get; set; }

    public int? ToAccountId { get; set; }
    public Account? ToAccount { get; set; }

    // Balance snapshots at time of transaction — useful for statements/audit trail
    public decimal? FromAccountBalanceAfter { get; set; }
    public decimal? ToAccountBalanceAfter { get; set; }
}