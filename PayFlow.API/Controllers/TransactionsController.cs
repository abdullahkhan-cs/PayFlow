using System.Security.Claims;
using PayFlow.Application.Common;
using PayFlow.Application.DTOs.Transactions;
using PayFlow.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace PayFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TransactionsController : ControllerBase
{
    private readonly ITransactionService _transactionService;

    public TransactionsController(ITransactionService transactionService)
    {
        _transactionService = transactionService;
    }

    private string CurrentUserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub")!;

    private bool IsStaffOrAdmin => User.IsInRole("Admin") || User.IsInRole("Teller");

    [HttpPost("deposit")]
    [Authorize(Roles = "Admin,Teller")]
    public async Task<IActionResult> Deposit(DepositWithdrawDto dto)
    {
        try
        {
            var result = await _transactionService.DepositAsync(dto);
            return Ok(ApiResponse<TransactionDto>.SuccessResponse(result, "Deposit successful."));
        }
        catch (Exception ex) when (ex is KeyNotFoundException or InvalidOperationException)
        {
            return BadRequest(ApiResponse<string>.FailResponse(ex.Message));
        }
    }

    [HttpPost("withdraw")]
    [Authorize(Roles = "Admin,Teller")]
    public async Task<IActionResult> Withdraw(DepositWithdrawDto dto)
    {
        try
        {
            var result = await _transactionService.WithdrawAsync(dto);
            return Ok(ApiResponse<TransactionDto>.SuccessResponse(result, "Withdrawal successful."));
        }
        catch (Exception ex) when (ex is KeyNotFoundException or InvalidOperationException)
        {
            return BadRequest(ApiResponse<string>.FailResponse(ex.Message));
        }
    }

    [HttpPost("transfer")]
    public async Task<IActionResult> Transfer(TransferDto dto)
    {
        try
        {
            var result = await _transactionService.TransferAsync(dto);
            return Ok(ApiResponse<TransactionDto>.SuccessResponse(result, "Transfer successful."));
        }
        catch (Exception ex) when (ex is ArgumentException or KeyNotFoundException or InvalidOperationException)
        {
            return BadRequest(ApiResponse<string>.FailResponse(ex.Message));
        }
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetTransaction(int id)
    {
        var transaction = await _transactionService.GetTransactionByIdAsync(id);
        if (transaction == null)
            return NotFound(ApiResponse<string>.FailResponse("Transaction not found."));

        return Ok(ApiResponse<TransactionDto>.SuccessResponse(transaction));
    }

    [HttpGet("account/{accountId}")]
    public async Task<IActionResult> GetAccountHistory(int accountId, [FromQuery] TransactionQueryParams query)
    {
        try
        {
            var result = await _transactionService.GetAccountHistoryAsync(accountId, CurrentUserId, IsStaffOrAdmin, query);
            return Ok(ApiResponse<PagedResult<TransactionDto>>.SuccessResponse(result));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponse<string>.FailResponse(ex.Message));
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
    }
}