namespace PayFlow.Application.DTOs.Dashboard;

public class DashboardSummaryDto
{
    public int TodayTransactionCount { get; set; }
    public decimal TodayDepositTotal { get; set; }
    public decimal TodayWithdrawalTotal { get; set; }
    public decimal TodayTransferTotal { get; set; }
    public int TotalActiveAccounts { get; set; }
    public decimal TotalBankBalance { get; set; }
    public List<FlaggedTransactionDto> FlaggedTransactions { get; set; } = new();
    public List<TransactionTypeBreakdownDto> TransactionTypeBreakdown { get; set; } = new();
    public List<DailyVolumeDto> LastSevenDaysVolume { get; set; } = new();
}

public class FlaggedTransactionDto
{
    public string ReferenceNumber { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Type { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class TransactionTypeBreakdownDto
{
    public string Type { get; set; } = string.Empty;
    public int Count { get; set; }
    public decimal TotalAmount { get; set; }
}

public class DailyVolumeDto
{
    public DateTime Date { get; set; }
    public decimal TotalVolume { get; set; }
    public int TransactionCount { get; set; }
}
