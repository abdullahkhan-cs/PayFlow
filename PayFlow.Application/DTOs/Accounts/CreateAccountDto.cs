using System.ComponentModel.DataAnnotations;

namespace PayFlow.Application.DTOs.Accounts;

public class CreateAccountDto
{
    [Required]
    public string CustomerEmail { get; set; } = string.Empty; // Teller/Admin opens account for this customer

    [Required]
    public string AccountType { get; set; } = string.Empty; // "Savings" or "Current"

    public decimal InitialDeposit { get; set; } = 0;
}
