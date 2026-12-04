using FluentValidation;
using MediatR;
using MediCore.Application.Common;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Auth;

public sealed record LoginCommand(string Email, string Password) : IRequest<AuthResponse>;

public sealed class LoginCommandValidator : AbstractValidator<LoginCommand>
{
    public LoginCommandValidator()
    {
        RuleFor(x => x.Email).NotEmpty().MaximumLength(256);
        RuleFor(x => x.Password).NotEmpty().MaximumLength(200);
    }
}

public sealed class LoginCommandHandler(
    IAppDbContext db,
    IPasswordHasher hasher,
    AuthSessionService sessions,
    IDateTimeProvider clock) : IRequestHandler<LoginCommand, AuthResponse>
{
    // One message for "no such user" and "wrong password" so the form cannot be used to find valid emails.
    private const string BadCredentials = "Incorrect email or password.";

    public async Task<AuthResponse> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, cancellationToken);

        if (user is null)
            throw new UnauthorizedException(BadCredentials);

        var now = clock.UtcNow;

        if (!user.IsActive)
            throw new AccountLockedException("This account has been deactivated.");

        if (user.IsLockedOut(now))
            throw new AccountLockedException("Too many failed attempts. The account is locked for a few minutes.");

        if (!hasher.Verify(user.PasswordHash, request.Password))
        {
            user.RegisterFailedLogin(now, AuthPolicy.MaxFailedAttempts, AuthPolicy.LockoutDuration);
            await db.SaveChangesAsync(cancellationToken);
            throw new UnauthorizedException(BadCredentials);
        }

        user.RegisterSuccessfulLogin(now);
        var response = sessions.StartSession(user);
        await db.SaveChangesAsync(cancellationToken);

        return response;
    }
}
