using PayFlow.Domain.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace PayFlow.Infrastructure.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options) { }

    public DbSet<Account> Accounts { get; set; }
    public DbSet<Transaction> Transactions { get; set; }
    public DbSet<TransactionLimit> TransactionLimits { get; set; }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder); // REQUIRED — sets up Identity tables

        // ---------- Account ----------
        builder.Entity<Account>(entity =>
        {
            entity.Property(a => a.AccountNumber).IsRequired().HasMaxLength(20);
            entity.HasIndex(a => a.AccountNumber).IsUnique();
            entity.Property(a => a.Balance).HasColumnType("decimal(18,2)");

            entity.HasOne(a => a.Owner)
                  .WithMany(u => u.Accounts)
                  .HasForeignKey(a => a.OwnerId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- Transaction ----------
        builder.Entity<Transaction>(entity =>
        {
            entity.Property(t => t.ReferenceNumber).IsRequired().HasMaxLength(30);
            entity.HasIndex(t => t.ReferenceNumber).IsUnique();
            entity.Property(t => t.Amount).HasColumnType("decimal(18,2)");
            entity.Property(t => t.FromAccountBalanceAfter).HasColumnType("decimal(18,2)");
            entity.Property(t => t.ToAccountBalanceAfter).HasColumnType("decimal(18,2)");

            // CRITICAL: Restrict on BOTH — otherwise SQL Server throws a
            // multiple-cascade-path error since both FKs point to the same table (Account)
            entity.HasOne(t => t.FromAccount)
                  .WithMany(a => a.OutgoingTransactions)
                  .HasForeignKey(t => t.FromAccountId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(t => t.ToAccount)
                  .WithMany(a => a.IncomingTransactions)
                  .HasForeignKey(t => t.ToAccountId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- TransactionLimit ----------
        builder.Entity<TransactionLimit>(entity =>
        {
            entity.Property(l => l.DailyTransferLimit).HasColumnType("decimal(18,2)");
            entity.Property(l => l.MinimumBalance).HasColumnType("decimal(18,2)");

            entity.HasOne(l => l.Account)
                  .WithOne()
                  .HasForeignKey<TransactionLimit>(l => l.AccountId)
                  .OnDelete(DeleteBehavior.Cascade); // deleting account deletes its limit config
        });
    }
}