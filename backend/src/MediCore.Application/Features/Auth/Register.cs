using FluentValidation;
using MediatR;
using MediCore.Application.Common;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Identity;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Auth;

/// <summary>Shared password rules so register, reset and change-password all agree.</summary>
internal static class PasswordRules
{
    public static IRuleBuilderOptions<T, string> MustBeStrong<T>(this IRuleBuilder<T, string> rule) => rule
        .NotEmpty()
        .MinimumLength(8).WithMessage("The password must be at least 8 characters long.")
        .MaximumLength(100)
        .Matches("[A-Z]").WithMessage("The password needs at least one uppercase letter.")
        .Matches("[a-z]").WithMessage("The password needs at least one lowercase letter.")
        .Matches("[0-9]").WithMessage("The password needs at least one digit.");
}

public sealed record RegisterCommand(string FullName, string Email, string Password) : IRequest<AuthResponse>;

public sealed class RegisterCommandValidator : AbstractValidator<RegisterCommand>
{
    public RegisterCommandValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Password).MustBeStrong();
    }
}

/// <summary>
/// Self-service sign-up. New accounts always get the least-privileged working role (Receptionist);
/// an administrator can switch the feature off with Auth:AllowSelfRegistration.
/// </summary>
public sealed class RegisterCommandHandler(
    IAppDbContext db,
    IPasswordHasher hasher,
    AuthSessionService sessions,
    AuthSettings settings,
    IDateTimeProvider clock) : IRequestHandler<RegisterCommand, AuthResponse>
{
    public async Task<AuthResponse> Handle(RegisterCommand request, CancellationToken cancellationToken)
    {
        if (!settings.AllowSelfRegistration)
            throw new ForbiddenException("Self-registration is turned off. Ask an administrator for an account.");

        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email, cancellationToken))
            throw new ConflictException("An account with this email already exists.");

        var user = User.Create(request.FullName, email, hasher.Hash(request.Password), Role.Receptionist);
        user.RegisterSuccessfulLogin(clock.UtcNow);
        db.Users.Add(user);

        var response = sessions.StartSession(user);
        await db.SaveChangesAsync(cancellationToken);

        return response;
    }
}
