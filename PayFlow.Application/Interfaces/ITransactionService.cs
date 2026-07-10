using PayFlow.Application.Common;
using PayFlow.Application.DTOs.Transactions;

namespace PayFlow.Application.Interfaces;

public interface ITransactionService
{
    Task<TransactionDto> DepositAsync(DepositWithdrawDto dto);
    Task<TransactionDto> WithdrawAsync(DepositWithdrawDto dto);
    Task<TransactionDto> TransferAsync(TransferDto dto);
    Task<TransactionDto?> GetTransactionByIdAsync(int id);
    Task<PagedResult<TransactionDto>> GetAccountHistoryAsync(int accountId, string requestingUserId, bool isStaff, TransactionQueryParams query);
}