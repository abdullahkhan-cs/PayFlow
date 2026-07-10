using PayFlow.Application.DTOs.Accounts;

namespace PayFlow.Application.Interfaces;

public interface IAccountService
{
    Task<AccountDto> CreateAccountAsync(CreateAccountDto dto);
    Task<BalanceDto?> GetBalanceAsync(int accountId, string requestingUserId, bool isStaff);
    Task<List<AccountDto>> GetMyAccountsAsync(string customerId);
    Task<AccountDto?> GetAccountByIdAsync(int accountId);
    Task<bool> SetAccountStatusAsync(int accountId, string status);
    Task<int?> GetAccountIdByNumberAsync(string accountNumber);
    Task<PublicAccountInfoDto?> GetPublicAccountInfoAsync(int accountId);
}