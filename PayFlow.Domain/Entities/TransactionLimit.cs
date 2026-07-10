namespace PayFlow.Domain.Entities;

public class TransactionLimit
{
    public int Id { get; set; }
    public int AccountId { get; set; }
    public Account Account { get; set; } = null!;

    public decimal DailyTransferLimit { get; set; } = 100000; // default limit
    public decimal MinimumBalance { get; set; } = 500;         // default minimum balance
}