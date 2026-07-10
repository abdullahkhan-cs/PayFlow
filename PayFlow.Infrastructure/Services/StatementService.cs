using PayFlow.Application.Interfaces;
using PayFlow.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace PayFlow.Infrastructure.Services;

public class StatementService : IStatementService
{
    private readonly ApplicationDbContext _context;

    public StatementService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<byte[]> GenerateStatementAsync(
        int accountId, DateTime fromDate, DateTime toDate, string requestingUserId, bool isStaff)
    {
        var account = await _context.Accounts
            .Include(a => a.Owner)
            .FirstOrDefaultAsync(a => a.Id == accountId);

        if (account == null)
            throw new KeyNotFoundException("Account not found.");

        if (!isStaff && account.OwnerId != requestingUserId)
            throw new UnauthorizedAccessException("You can only generate statements for your own account.");

        var transactions = await _context.Transactions
            .Where(t => (t.FromAccountId == accountId || t.ToAccountId == accountId)
                     && t.CreatedAt.Date >= fromDate.Date
                     && t.CreatedAt.Date <= toDate.Date)
            .OrderBy(t => t.CreatedAt)
            .ToListAsync();

        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(30);
                page.DefaultTextStyle(x => x.FontSize(10));

                page.Header().Column(col =>
                {
                    col.Item().Text("PayFlow Bank").FontSize(20).Bold();
                    col.Item().Text("Account Statement").FontSize(14);
                    col.Item().PaddingTop(10).Text($"Account Holder: {account.Owner.FullName}");
                    col.Item().Text($"Account Number: {account.AccountNumber}");
                    col.Item().Text($"Statement Period: {fromDate:dd MMM yyyy} - {toDate:dd MMM yyyy}");
                    col.Item().Text($"Current Balance: {account.Balance:C}");
                    col.Item().PaddingBottom(10).LineHorizontal(1);
                });

                page.Content().Table(table =>
                {
                    table.ColumnsDefinition(columns =>
                    {
                        columns.RelativeColumn(2); // Date
                        columns.RelativeColumn(2); // Reference
                        columns.RelativeColumn(2); // Type
                        columns.RelativeColumn(2); // Amount
                        columns.RelativeColumn(2); // Balance After
                    });

                    table.Header(header =>
                    {
                        header.Cell().Text("Date").Bold();
                        header.Cell().Text("Reference").Bold();
                        header.Cell().Text("Type").Bold();
                        header.Cell().Text("Amount").Bold();
                        header.Cell().Text("Balance After").Bold();
                    });

                    foreach (var t in transactions)
                    {
                        var isCredit = t.ToAccountId == accountId;
                        var balanceAfter = isCredit ? t.ToAccountBalanceAfter : t.FromAccountBalanceAfter;
                        var displayAmount = isCredit ? $"+{t.Amount:C}" : $"-{t.Amount:C}";

                        table.Cell().Text(t.CreatedAt.ToString("dd MMM yyyy"));
                        table.Cell().Text(t.ReferenceNumber);
                        table.Cell().Text(t.Type.ToString());
                        table.Cell().Text(displayAmount);
                        table.Cell().Text(balanceAfter?.ToString("C") ?? "-");
                    }
                });

                page.Footer().AlignCenter().Text(x =>
                {
                    x.Span("Generated on ").FontSize(8);
                    x.Span(DateTime.UtcNow.ToString("dd MMM yyyy HH:mm")).FontSize(8);
                });
            });
        });

        return document.GeneratePdf();
    }
}
