using PayFlow.Application.Common;
using PayFlow.Application.DTOs.Auth;
using PayFlow.Application.Interfaces;
using PayFlow.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace PayFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;

    public AuthController(
        UserManager<ApplicationUser> userManager,
        IJwtTokenGenerator jwtTokenGenerator)
    {
        _userManager = userManager;
        _jwtTokenGenerator = jwtTokenGenerator;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        var existingUser = await _userManager.FindByEmailAsync(dto.Email);
        if (existingUser != null)
            return BadRequest(ApiResponse<string>.FailResponse("Email already registered."));

        var user = new ApplicationUser
        {
            UserName = dto.Email,
            Email = dto.Email,
            FullName = dto.FullName,
            NationalId = dto.NationalId,
            Address = dto.Address
        };

        var result = await _userManager.CreateAsync(user, dto.Password);
        if (!result.Succeeded)
            return BadRequest(ApiResponse<string>.FailResponse(
                "Registration failed.",
                result.Errors.Select(e => e.Description).ToList()));

        await _userManager.AddToRoleAsync(user, "Customer");

        var token = _jwtTokenGenerator.GenerateToken(user, new List<string> { "Customer" });

        var response = new AuthResponseDto
        {
            Token = token,
            FullName = user.FullName,
            Email = user.Email!,
            Roles = new List<string> { "Customer" }
        };

        return Ok(ApiResponse<AuthResponseDto>.SuccessResponse(response, "Registration successful."));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        if (user == null)
            return Unauthorized(ApiResponse<string>.FailResponse("Invalid credentials."));

        var isPasswordValid = await _userManager.CheckPasswordAsync(user, dto.Password);
        if (!isPasswordValid)
            return Unauthorized(ApiResponse<string>.FailResponse("Invalid credentials."));

        var roles = await _userManager.GetRolesAsync(user);
        var token = _jwtTokenGenerator.GenerateToken(user, roles);

        var response = new AuthResponseDto
        {
            Token = token,
            FullName = user.FullName,
            Email = user.Email!,
            Roles = roles
        };

        return Ok(ApiResponse<AuthResponseDto>.SuccessResponse(response, "Login successful."));
    }
}