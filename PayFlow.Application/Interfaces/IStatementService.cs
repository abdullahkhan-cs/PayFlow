namespace PayFlow.Application.Interfaces;

public interface IStatementService
{
    Task<byte[]> GenerateStatementAsync(int accountId, DateTime fromDate, DateTime toDate, string requestingUserId, bool isStaff);
}
