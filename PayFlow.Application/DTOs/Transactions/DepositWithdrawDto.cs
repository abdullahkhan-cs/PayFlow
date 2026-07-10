using System.ComponentModel.DataAnnotations;

namespace PayFlow.Application.DTOs.Transactions;

public class DepositWithdrawDto
{
    [Required]
    public int AccountId { get; set; }

    [Required, Range(0.01, 10000000)]
    public decimal Amount { get; set; }

    public string? Description { get; set; }
}
