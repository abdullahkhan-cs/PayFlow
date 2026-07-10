using Microsoft.AspNetCore.Identity;

namespace PayFlow.Domain.Entities;

public class ApplicationUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
    public string NationalId { get; set; } = string.Empty; // CNIC
    public string? Address { get; set; }

    public ICollection<Account> Accounts { get; set; } = new List<Account>();
}