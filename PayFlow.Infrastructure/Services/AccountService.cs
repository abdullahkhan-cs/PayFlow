using PayFlow.Application.DTOs.Accounts;
using PayFlow.Application.Interfaces;
using PayFlow.Domain.Entities;
using PayFlow.Domain.Enums;
using PayFlow.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace PayFlow.Infrastructure.Services;

public class AccountService : IAccountService
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;

    public AccountService(ApplicationDbContext context, UserManager<ApplicationUser> userManager)
    {
        _context = context;
        _userManager = userManager;
    }

    public async Task<AccountDto> CreateAccountAsync(CreateAccountDto dto)
    {
        if (!Enum.TryParse<AccountType>(dto.AccountType, true, out var accountType))
            throw new ArgumentException("Invalid account type. Use 'Savings' or 'Current'.");

        var customer = await _userManager.FindByEmailAsync(dto.CustomerEmail);
        if (customer == null)
            throw new KeyNotFoundException("Customer not found.");

        if (dto.InitialDeposit < 0)
            throw new ArgumentException("Initial deposit cannot be negative.");

        var account = new Account
        {
            AccountNumber = GenerateAccountNumber(),
            Type = accountType,
            Status = AccountStatus.Active,
            Balance = dto.InitialDeposit,
            OwnerId = customer.Id,
            CreatedAt = DateTime.UtcNow
        };

        _context.Accounts.Add(account);
        await _context.SaveChangesAsync();

        // Create default transaction limit config for this account
        var limit = new TransactionLimit
        {
            AccountId = account.Id,
            DailyTransferLimit = 100000,
            MinimumBalance = 0
        };
        _context.TransactionLimits.Add(limit);
        await _context.SaveChangesAsync();

        return new AccountDto
        {
            Id = account.Id,
            AccountNumber = account.AccountNumber,
            OwnerName = customer.FullName,
            Type = account.Type.ToString(),
            Status = account.Status.ToString(),
            Balance = account.Balance,
            CreatedAt = account.CreatedAt
        };
    }

    public async Task<BalanceDto?> GetBalanceAsync(int accountId, string requestingUserId, bool isStaff)
    {
        var account = await _context.Accounts.FindAsync(accountId);
        if (account == null) return null;

        // Customers can only check their own account balance
        if (!isStaff && account.OwnerId != requestingUserId)
            throw new UnauthorizedAccessException("You can only view your own account balance.");

        return new BalanceDto
        {
            AccountNumber = account.AccountNumber,
            Balance = account.Balance,
            Status = account.Status.ToString()
        };
    }

    public async Task<List<AccountDto>> GetMyAccountsAsync(string customerId)
    {
        return await _context.Accounts
            .Include(a => a.Owner)
            .Where(a => a.OwnerId == customerId)
            .AsNoTracking()
            .Select(a => new AccountDto
            {
                Id = a.Id,
                AccountNumber = a.AccountNumber,
                OwnerName = a.Owner.FullName,
                Type = a.Type.ToString(),
                Status = a.Status.ToString(),
                Balance = a.Balance,
                CreatedAt = a.CreatedAt
            })
            .ToListAsync();
    }

    public async Task<AccountDto?> GetAccountByIdAsync(int accountId)
    {
        return await _context.Accounts
            .Include(a => a.Owner)
            .AsNoTracking()
            .Where(a => a.Id == accountId)
            .Select(a => new AccountDto
            {
                Id = a.Id,
                AccountNumber = a.AccountNumber,
                OwnerName = a.Owner.FullName,
                Type = a.Type.ToString(),
                Status = a.Status.ToString(),
                Balance = a.Balance,
                CreatedAt = a.CreatedAt
            })
            .FirstOrDefaultAsync();
    }

    public async Task<bool> SetAccountStatusAsync(int accountId, string status)
    {
        if (!Enum.TryParse<AccountStatus>(status, true, out var statusEnum))
            throw new ArgumentException("Invalid status. Use 'Active', 'Frozen', or 'Closed'.");

        var account = await _context.Accounts.FindAsync(accountId);
        if (account == null) return false;

        account.Status = statusEnum;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<int?> GetAccountIdByNumberAsync(string accountNumber)
    {
        var account = await _context.Accounts
            .FirstOrDefaultAsync(a => a.AccountNumber == accountNumber);
        return account?.Id;
    }

    public async Task<PublicAccountInfoDto?> GetPublicAccountInfoAsync(int accountId)
    {
        return await _context.Accounts
            .Include(a => a.Owner)
            .AsNoTracking()
            .Where(a => a.Id == accountId)
            .Select(a => new PublicAccountInfoDto
            {
                Id = a.Id,
                AccountNumber = a.AccountNumber,
                OwnerName = a.Owner.FullName
            })
            .FirstOrDefaultAsync();
    }

    private static string GenerateAccountNumber()
    {
        // Simple 10-digit account number generator
        var random = new Random();
        return random.NextInt64(1000000000, 9999999999).ToString();
    }
}