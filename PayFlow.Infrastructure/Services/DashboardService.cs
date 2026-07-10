using PayFlow.Application.DTOs.Dashboard;
using PayFlow.Application.Interfaces;
using PayFlow.Domain.Enums;
using PayFlow.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace PayFlow.Infrastructure.Services;

public class DashboardService : IDashboardService
{
    private readonly ApplicationDbContext _context;

    // Simple fraud-simulation threshold — flag any single transaction above this amount
    private const decimal FlagThreshold = 50000;

    public DashboardService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<DashboardSummaryDto> GetSummaryAsync()
    {
        var today = DateTime.UtcNow.Date;
        var sevenDaysAgo = today.AddDays(-6);

        // ---------- Today's transactions ----------
        var todayTransactions = await _context.Transactions
            .Where(t => t.CreatedAt.Date == today && t.Status == TransactionStatus.Completed)
            .ToListAsync();

        var todayTransactionCount = todayTransactions.Count;
        var todayDepositTotal = todayTransactions.Where(t => t.Type == TransactionType.Deposit).Sum(t => t.Amount);
        var todayWithdrawalTotal = todayTransactions.Where(t => t.Type == TransactionType.Withdrawal).Sum(t => t.Amount);
        var todayTransferTotal = todayTransactions.Where(t => t.Type == TransactionType.Transfer).Sum(t => t.Amount);

        // ---------- Account overview ----------
        var totalActiveAccounts = await _context.Accounts.CountAsync(a => a.Status == AccountStatus.Active);
        var totalBankBalance = await _context.Accounts.SumAsync(a => (decimal?)a.Balance) ?? 0;

        // ---------- Flagged transactions (last 7 days, above threshold) ----------
        var flaggedTransactions = await _context.Transactions
            .Where(t => t.CreatedAt.Date >= sevenDaysAgo
                     && t.Amount >= FlagThreshold
                     && t.Status == TransactionStatus.Completed)
            .OrderByDescending(t => t.Amount)
            .Take(10)
            .Select(t => new FlaggedTransactionDto
            {
                ReferenceNumber = t.ReferenceNumber,
                Amount = t.Amount,
                Type = t.Type.ToString(),
                CreatedAt = t.CreatedAt
            })
            .ToListAsync();

        // ---------- Transaction type breakdown (all time) ----------
        var typeBreakdown = await _context.Transactions
            .Where(t => t.Status == TransactionStatus.Completed)
            .GroupBy(t => t.Type)
            .Select(g => new TransactionTypeBreakdownDto
            {
                Type = g.Key.ToString(),
                Count = g.Count(),
                TotalAmount = g.Sum(x => x.Amount)
            })
            .ToListAsync();

        // ---------- Last 7 days volume ----------
        var recentTransactions = await _context.Transactions
            .Where(t => t.CreatedAt.Date >= sevenDaysAgo && t.Status == TransactionStatus.Completed)
            .ToListAsync();

        var dailyVolume = Enumerable.Range(0, 7)
            .Select(offset => sevenDaysAgo.AddDays(offset))
            .Select(date => new DailyVolumeDto
            {
                Date = date,
                TotalVolume = recentTransactions.Where(t => t.CreatedAt.Date == date).Sum(t => t.Amount),
                TransactionCount = recentTransactions.Count(t => t.CreatedAt.Date == date)
            })
            .ToList();

        return new DashboardSummaryDto
        {
            TodayTransactionCount = todayTransactionCount,
            TodayDepositTotal = todayDepositTotal,
            TodayWithdrawalTotal = todayWithdrawalTotal,
            TodayTransferTotal = todayTransferTotal,
            TotalActiveAccounts = totalActiveAccounts,
            TotalBankBalance = totalBankBalance,
            FlaggedTransactions = flaggedTransactions,
            TransactionTypeBreakdown = typeBreakdown,
            LastSevenDaysVolume = dailyVolume
        };
    }
}
