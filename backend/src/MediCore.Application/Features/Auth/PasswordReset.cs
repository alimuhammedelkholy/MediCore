using FluentValidation;
using MediatR;
using MediCore.Application.Common;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Auth;

public sealed record ForgotPasswordCommand(string Email) : IRequest<ForgotPasswordResponse>;

/// <summary>
/// Always the same answer, whether or not the email exists, so the form cannot be used to find accounts.
/// <see cref="ResetToken"/> is only filled when Auth:ExposeResetToken is on (development, no mail server).
/// </summary>
public sealed record ForgotPasswordResponse(string Message, string? ResetToken);

public sealed class ForgotPasswordCommandValidator : AbstractValidator<ForgotPasswordCommand>
{
    public ForgotPasswordCommandValidator() => RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
}

public sealed class ForgotPasswordCommandHandler(
    IAppDbContext db,
    ITokenService tokens,
    IEmailSender email,
    AuthSettings settings,
    IDateTimeProvider clock) : IRequestHandler<ForgotPasswordCommand, ForgotPasswordResponse>
{
    private const string Answer = "If an account exists for that email, a reset link has been sent.";

    public async Task<ForgotPasswordResponse> Handle(ForgotPasswordCommand request, CancellationToken cancellationToken)
    {
        var address = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == address && u.IsActive, cancellationToken);

        if (user is null)
            return new ForgotPasswordResponse(Answer, null);

        var token = tokens.CreateRefreshToken();
        user.StartPasswordReset(tokens.HashRefreshToken(token), clock.UtcNow, AuthPolicy.PasswordResetLifetime);
        await db.SaveChangesAsync(cancellationToken);

        var link = $"{settings.FrontendBaseUrl.TrimEnd('/')}/reset-password" +
                   $"?email={Uri.EscapeDataString(address)}&token={Uri.EscapeDataString(token)}";

        await email.SendAsync(
            address,
            "Reset your MediCore password",
            $"Hello {user.FullName},\n\nUse this link to choose a new password (valid for " +
            $"{AuthPolicy.PasswordResetLifetime.TotalMinutes:0} minutes):\n{link}\n\n" +
            "If you did not ask for this, you can ignore this message.",
            cancellationToken);

        return new ForgotPasswordResponse(Answer, settings.ExposeResetToken ? token : null);
    }
}

public sealed record ResetPasswordCommand(string Email, string Token, string NewPassword) : IRequest;

public sealed class ResetPasswordCommandValidator : AbstractValidator<ResetPasswordCommand>
{
    public ResetPasswordCommandValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Token).NotEmpty().MaximumLength(500);
        RuleFor(x => x.NewPassword).MustBeStrong();
    }
}

public sealed class ResetPasswordCommandHandler(
    IAppDbContext db,
    IPasswordHasher hasher,
    ITokenService tokens,
    IDateTimeProvider clock) : IRequestHandler<ResetPasswordCommand>
{
    private const string Invalid = "This reset link is invalid or has expired. Request a new one.";

    public async Task Handle(ResetPasswordCommand request, CancellationToken cancellationToken)
    {
        var now = clock.UtcNow;
        var address = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == address && u.IsActive, cancellationToken)
            ?? throw new UnauthorizedException(Invalid);

        if (!user.IsPasswordResetTokenValid(tokens.HashRefreshToken(request.Token), now))
            throw new UnauthorizedException(Invalid);

        user.ChangePassword(hasher.Hash(request.NewPassword));
        await RevokeAllSessionsAsync(db, user.Id, now, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }

    internal static async Task RevokeAllSessionsAsync(IAppDbContext db, Guid userId, DateTime now, CancellationToken ct)
    {
        var active = await db.RefreshTokens.Where(t => t.UserId == userId && t.RevokedAt == null).ToListAsync(ct);
        foreach (var token in active)
            token.Revoke(now);
    }
}

public sealed record ChangePasswordCommand(string CurrentPassword, string NewPassword) : IRequest;

public sealed class ChangePasswordCommandValidator : AbstractValidator<ChangePasswordCommand>
{
    public ChangePasswordCommandValidator()
    {
        RuleFor(x => x.CurrentPassword).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NewPassword).MustBeStrong();
        RuleFor(x => x.NewPassword).NotEqual(x => x.CurrentPassword)
            .WithMessage("The new password must be different from the current one.");
    }
}

public sealed class ChangePasswordCommandHandler(
    IAppDbContext db,
    ICurrentUser currentUser,
    IPasswordHasher hasher,
    IDateTimeProvider clock) : IRequestHandler<ChangePasswordCommand>
{
    public async Task Handle(ChangePasswordCommand request, CancellationToken cancellationToken)
    {
        var id = currentUser.UserId ?? throw new UnauthorizedException();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id && u.IsActive, cancellationToken)
            ?? throw new UnauthorizedException("The session is no longer valid.");

        if (!hasher.Verify(user.PasswordHash, request.CurrentPassword))
            throw new Domain.Exceptions.DomainException("Auth.WrongPassword", "The current password is not correct.");

        user.ChangePassword(hasher.Hash(request.NewPassword));
        await ResetPasswordCommandHandler.RevokeAllSessionsAsync(db, user.Id, clock.UtcNow, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }
}
