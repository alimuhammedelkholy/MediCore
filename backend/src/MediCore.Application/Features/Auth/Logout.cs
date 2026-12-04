using FluentValidation;
using MediatR;
using MediCore.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Auth;

public sealed record LogoutCommand(string RefreshToken) : IRequest;

public sealed class LogoutCommandValidator : AbstractValidator<LogoutCommand>
{
    public LogoutCommandValidator() => RuleFor(x => x.RefreshToken).NotEmpty().MaximumLength(500);
}

public sealed class LogoutCommandHandler(IAppDbContext db, ITokenService tokens, IDateTimeProvider clock)
    : IRequestHandler<LogoutCommand>
{
    public async Task Handle(LogoutCommand request, CancellationToken cancellationToken)
    {
        var hash = tokens.HashRefreshToken(request.RefreshToken);
        var stored = await db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, cancellationToken);

        // Signing out twice, or with an unknown token, is not an error: the goal is already met.
        if (stored is null || stored.IsRevoked)
            return;

        stored.Revoke(clock.UtcNow);
        await db.SaveChangesAsync(cancellationToken);
    }
}
