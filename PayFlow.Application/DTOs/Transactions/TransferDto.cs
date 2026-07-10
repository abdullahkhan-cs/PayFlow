using System.ComponentModel.DataAnnotations;

namespace PayFlow.Application.DTOs.Transactions;

public class TransferDto
{
    [Required]
    public int FromAccountId { get; set; }

    [Required]
    public int ToAccountId { get; set; }

    [Required, Range(0.01, 10000000)]
    public decimal Amount { get; set; }

    public string? Description { get; set; }
}
