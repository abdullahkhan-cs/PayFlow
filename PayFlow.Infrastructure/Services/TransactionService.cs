using PayFlow.Application.Common;
using PayFlow.Application.DTOs.Transactions;
using PayFlow.Application.Interfaces;
using PayFlow.Domain.Entities;
using PayFlow.Domain.Enums;
using PayFlow.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace PayFlow.Infrastructure.Services;

public class TransactionService : ITransactionService
{
    private readonly ApplicationDbContext _context;

    public TransactionService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<TransactionDto> DepositAsync(DepositWithdrawDto dto)
    {
        var account = await _context.Accounts.FindAsync(dto.AccountId);
        if (account == null)
            throw new KeyNotFoundException("Account not found.");

        if (account.Status != AccountStatus.Active)
            throw new InvalidOperationException($"Account is {account.Status} — deposits not allowed.");

        account.Balance += dto.Amount;

        var transaction = new Transaction
        {
            ReferenceNumber = GenerateReferenceNumber(),
            Type = TransactionType.Deposit,
            Status = TransactionStatus.Completed,
            Amount = dto.Amount,
            Description = dto.Description,
            ToAccountId = account.Id,
            ToAccountBalanceAfter = account.Balance,
            CreatedAt = DateTime.UtcNow
        };

        _context.Transactions.Add(transaction);
        await _context.SaveChangesAsync();

        return await MapToDto(transaction.Id) ?? throw new Exception("Failed to load transaction.");
    }

    public async Task<TransactionDto> WithdrawAsync(DepositWithdrawDto dto)
    {
        var account = await _context.Accounts.FindAsync(dto.AccountId);
        if (account == null)
            throw new KeyNotFoundException("Account not found.");

        if (account.Status != AccountStatus.Active)
            throw new InvalidOperationException($"Account is {account.Status} — withdrawals not allowed.");

        var limit = await _context.TransactionLimits.FirstOrDefaultAsync(l => l.AccountId == account.Id);
        var minimumBalance = 0m; // Minimum balance is zero, no limit

        if (account.Balance - dto.Amount < minimumBalance)
            throw new InvalidOperationException(
                $"Insufficient funds. Withdrawal would breach minimum balance of {minimumBalance:C}.");

        account.Balance -= dto.Amount;

        var transaction = new Transaction
        {
            ReferenceNumber = GenerateReferenceNumber(),
            Type = TransactionType.Withdrawal,
            Status = TransactionStatus.Completed,
            Amount = dto.Amount,
            Description = dto.Description,
            FromAccountId = account.Id,
            FromAccountBalanceAfter = account.Balance,
            CreatedAt = DateTime.UtcNow
        };

        _context.Transactions.Add(transaction);
        await _context.SaveChangesAsync();

        return await MapToDto(transaction.Id) ?? throw new Exception("Failed to load transaction.");
    }

    public async Task<TransactionDto> TransferAsync(TransferDto dto)
    {
        if (dto.FromAccountId == dto.ToAccountId)
            throw new ArgumentException("Cannot transfer to the same account.");

        // Start a database transaction — debit and credit must both succeed, or neither does
        await using var dbTransaction = await _context.Database.BeginTransactionAsync();

        try
        {
            var fromAccount = await _context.Accounts.FindAsync(dto.FromAccountId);
            if (fromAccount == null)
                throw new KeyNotFoundException("Source account not found.");

            var toAccount = await _context.Accounts.FindAsync(dto.ToAccountId);
            if (toAccount == null)
                throw new KeyNotFoundException("Destination account not found.");

            if (fromAccount.Status != AccountStatus.Active)
                throw new InvalidOperationException($"Source account is {fromAccount.Status}.");

            if (toAccount.Status != AccountStatus.Active)
                throw new InvalidOperationException($"Destination account is {toAccount.Status}.");

            // Minimum balance check
            var limit = await _context.TransactionLimits.FirstOrDefaultAsync(l => l.AccountId == fromAccount.Id);
            var minimumBalance = 0m; // Minimum balance is zero, no limit

            if (fromAccount.Balance - dto.Amount < minimumBalance)
                throw new InvalidOperationException(
                    $"Insufficient funds. Transfer would breach minimum balance of {minimumBalance:C}.");

            // Daily transfer limit check
            var dailyLimit = limit?.DailyTransferLimit ?? decimal.MaxValue;
            var today = DateTime.UtcNow.Date;
            var todaysTransferTotal = await _context.Transactions
                .Where(t => t.FromAccountId == fromAccount.Id
                         && t.Type == TransactionType.Transfer
                         && t.Status == TransactionStatus.Completed
                         && t.CreatedAt.Date == today)
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            if (todaysTransferTotal + dto.Amount > dailyLimit)
                throw new InvalidOperationException(
                    $"Daily transfer limit of {dailyLimit:C} would be exceeded.");

            // Perform the debit and credit
            fromAccount.Balance -= dto.Amount;
            toAccount.Balance += dto.Amount;

            var transaction = new Transaction
            {
                ReferenceNumber = GenerateReferenceNumber(),
                Type = TransactionType.Transfer,
                Status = TransactionStatus.Completed,
                Amount = dto.Amount,
                Description = dto.Description,
                FromAccountId = fromAccount.Id,
                ToAccountId = toAccount.Id,
                FromAccountBalanceAfter = fromAccount.Balance,
                ToAccountBalanceAfter = toAccount.Balance,
                CreatedAt = DateTime.UtcNow
            };

            _context.Transactions.Add(transaction);
            await _context.SaveChangesAsync();

            // Everything succeeded — commit the transaction
            await dbTransaction.CommitAsync();

            return await MapToDto(transaction.Id) ?? throw new Exception("Failed to load transaction.");
        }
        catch
        {
            // Something failed — roll back everything (debit and credit both undone)
            await dbTransaction.RollbackAsync();
            throw;
        }
    }

    public async Task<TransactionDto?> GetTransactionByIdAsync(int id) => await MapToDto(id);

    public async Task<PagedResult<TransactionDto>> GetAccountHistoryAsync(
        int accountId, string requestingUserId, bool isStaff, TransactionQueryParams query)
    {
        var account = await _context.Accounts.FindAsync(accountId);
        if (account == null)
            throw new KeyNotFoundException("Account not found.");

        if (!isStaff && account.OwnerId != requestingUserId)
            throw new UnauthorizedAccessException("You can only view your own account history.");

        var transactionsQuery = _context.Transactions
            .Where(t => t.FromAccountId == accountId || t.ToAccountId == accountId)
            .AsQueryable();

        if (query.FromDate.HasValue)
            transactionsQuery = transactionsQuery.Where(t => t.CreatedAt.Date >= query.FromDate.Value.Date);

        if (query.ToDate.HasValue)
            transactionsQuery = transactionsQuery.Where(t => t.CreatedAt.Date <= query.ToDate.Value.Date);

        if (!string.IsNullOrWhiteSpace(query.Type) && Enum.TryParse<TransactionType>(query.Type, true, out var typeEnum))
            transactionsQuery = transactionsQuery.Where(t => t.Type == typeEnum);

        if (query.MinAmount.HasValue)
            transactionsQuery = transactionsQuery.Where(t => t.Amount >= query.MinAmount);

        if (query.MaxAmount.HasValue)
            transactionsQuery = transactionsQuery.Where(t => t.Amount <= query.MaxAmount);

        var totalCount = await transactionsQuery.CountAsync();

        var ids = await transactionsQuery
            .OrderByDescending(t => t.CreatedAt)
            .Skip((query.PageNumber - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(t => t.Id)
            .ToListAsync();

        var items = new List<TransactionDto>();
        foreach (var id in ids)
        {
            var dto = await MapToDto(id);
            if (dto != null) items.Add(dto);
        }

        return new PagedResult<TransactionDto>
        {
            Items = items,
            TotalCount = totalCount,
            PageNumber = query.PageNumber,
            PageSize = query.PageSize
        };
    }

    private async Task<TransactionDto?> MapToDto(int id)
    {
        var t = await _context.Transactions
            .Include(x => x.FromAccount)
            .Include(x => x.ToAccount)
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id);

        if (t == null) return null;

        return new TransactionDto
        {
            Id = t.Id,
            ReferenceNumber = t.ReferenceNumber,
            Type = t.Type.ToString(),
            Status = t.Status.ToString(),
            Amount = t.Amount,
            Description = t.Description,
            FromAccountNumber = t.FromAccount?.AccountNumber,
            ToAccountNumber = t.ToAccount?.AccountNumber,
            CreatedAt = t.CreatedAt
        };
    }

    private static string GenerateReferenceNumber()
    {
        return $"TXN-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString()[..6].ToUpper()}";
    }
}