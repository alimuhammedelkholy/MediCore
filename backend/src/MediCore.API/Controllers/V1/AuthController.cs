using Asp.Versioning;
using MediatR;
using MediCore.Application.Features.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace MediCore.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
public class AuthController(ISender sender) : ControllerBase
{
    /// <summary>Signs in with email and password. Returns 401 for wrong credentials and 423 for a locked account.</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginCommand command, CancellationToken ct) =>
        Ok(await sender.Send(command, ct));

    /// <summary>Creates a Receptionist account and signs it in. Returns 409 if the email is taken, 403 if sign-up is disabled.</summary>
    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterCommand command, CancellationToken ct)
    {
        var session = await sender.Send(command, ct);
        return Created("/api/v1/auth/me", session);
    }

    /// <summary>Starts a password reset. Always answers 200 so it cannot be used to discover accounts.</summary>
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<ForgotPasswordResponse>> ForgotPassword(ForgotPasswordCommand command, CancellationToken ct) =>
        Ok(await sender.Send(command, ct));

    /// <summary>Sets a new password using the token from the reset link. Ends every session of that user.</summary>
    [HttpPost("reset-password")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<IActionResult> ResetPassword(ResetPasswordCommand command, CancellationToken ct)
    {
        await sender.Send(command, ct);
        return NoContent();
    }

    /// <summary>Changes the signed-in user's password. Other sessions are signed out.</summary>
    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordCommand command, CancellationToken ct)
    {
        await sender.Send(command, ct);
        return NoContent();
    }

    /// <summary>Exchanges a refresh token for a new access token. The refresh token is replaced on every call.</summary>
    [HttpPost("refresh")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AuthResponse>> Refresh(RefreshCommand command, CancellationToken ct) =>
        Ok(await sender.Send(command, ct));

    /// <summary>Ends the session by revoking the refresh token.</summary>
    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<IActionResult> Logout(LogoutCommand command, CancellationToken ct)
    {
        await sender.Send(command, ct);
        return NoContent();
    }

    /// <summary>The signed-in user with their current roles and permissions.</summary>
    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<CurrentUserDto>> Me(CancellationToken ct) =>
        Ok(await sender.Send(new GetCurrentUserQuery(), ct));
}
