namespace PayFlow.Application.DTOs.Accounts;

public class PublicAccountInfoDto
{
    public int Id { get; set; }
    public string AccountNumber { get; set; } = string.Empty;
    public string OwnerName { get; set; } = string.Empty;
}
