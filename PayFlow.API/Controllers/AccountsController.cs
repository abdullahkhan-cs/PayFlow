using System.Security.Claims;
using PayFlow.Application.Common;
using PayFlow.Application.DTOs.Accounts;
using PayFlow.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace PayFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AccountsController : ControllerBase
{
    private readonly IAccountService _accountService;
    private readonly IStatementService _statementService;

    public AccountsController(IAccountService accountService, IStatementService statementService)
    {
        _accountService = accountService;
        _statementService = statementService;
    }

    private string CurrentUserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub")!;

    private bool IsStaffOrAdmin => User.IsInRole("Admin") || User.IsInRole("Teller");

    [HttpPost]
    [Authorize(Roles = "Admin,Teller")]
    public async Task<IActionResult> CreateAccount(CreateAccountDto dto)
    {
        try
        {
            var account = await _accountService.CreateAccountAsync(dto);
            return CreatedAtAction(nameof(GetAccount), new { id = account.Id },
                ApiResponse<AccountDto>.SuccessResponse(account, "Account created successfully."));
        }
        catch (Exception ex) when (ex is ArgumentException or KeyNotFoundException)
        {
            return BadRequest(ApiResponse<string>.FailResponse(ex.Message));
        }
    }

    [HttpGet("{id}")]
    [Authorize(Roles = "Admin,Teller")]
    public async Task<IActionResult> GetAccount(int id)
    {
        var account = await _accountService.GetAccountByIdAsync(id);
        if (account == null)
            return NotFound(ApiResponse<string>.FailResponse("Account not found."));

        return Ok(ApiResponse<AccountDto>.SuccessResponse(account));
    }

    [HttpGet("{id}/balance")]
    public async Task<IActionResult> GetBalance(int id)
    {
        try
        {
            var balance = await _accountService.GetBalanceAsync(id, CurrentUserId, IsStaffOrAdmin);
            if (balance == null)
                return NotFound(ApiResponse<string>.FailResponse("Account not found."));

            return Ok(ApiResponse<BalanceDto>.SuccessResponse(balance));
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
    }

    [HttpGet("my")]
    public async Task<IActionResult> GetMyAccounts()
    {
        var accounts = await _accountService.GetMyAccountsAsync(CurrentUserId);
        return Ok(ApiResponse<List<AccountDto>>.SuccessResponse(accounts));
    }

    [HttpGet("lookup/{accountNumber}")]
    public async Task<IActionResult> LookupAccount(string accountNumber)
    {
        var id = await _accountService.GetAccountIdByNumberAsync(accountNumber);
        if (id == null)
            return NotFound(ApiResponse<string>.FailResponse("Account not found."));

        return Ok(ApiResponse<int>.SuccessResponse(id.Value));
    }

    [HttpGet("{id}/public-info")]
    public async Task<IActionResult> GetPublicAccountInfo(int id)
    {
        var info = await _accountService.GetPublicAccountInfoAsync(id);
        if (info == null)
            return NotFound(ApiResponse<string>.FailResponse("Account not found."));

        return Ok(ApiResponse<PublicAccountInfoDto>.SuccessResponse(info));
    }

    [HttpPut("{id}/status")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetStatus(int id, [FromQuery] string status)
    {
        try
        {
            var updated = await _accountService.SetAccountStatusAsync(id, status);
            if (!updated)
                return NotFound(ApiResponse<string>.FailResponse("Account not found."));

            return Ok(ApiResponse<string>.SuccessResponse("Updated", $"Account status set to {status}."));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<string>.FailResponse(ex.Message));
        }
    }

    [HttpGet("{id}/statement")]
    public async Task<IActionResult> GetStatement(int id, [FromQuery] DateTime fromDate, [FromQuery] DateTime toDate)
    {
        try
        {
            var pdfBytes = await _statementService.GenerateStatementAsync(id, fromDate, toDate, CurrentUserId, IsStaffOrAdmin);
            return File(pdfBytes, "application/pdf", $"Statement_Account{id}_{DateTime.UtcNow:yyyyMMdd}.pdf");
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