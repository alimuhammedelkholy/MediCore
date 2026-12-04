using FluentValidation;
using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Auth;

public sealed record RefreshCommand(string RefreshToken) : IRequest<AuthResponse>;

public sealed class RefreshCommandValidator : AbstractValidator<RefreshCommand>
{
    public RefreshCommandValidator() => RuleFor(x => x.RefreshToken).NotEmpty().MaximumLength(500);
}

public sealed class RefreshCommandHandler(
    IAppDbContext db,
    ITokenService tokens,
    AuthSessionService sessions,
    IDateTimeProvider clock) : IRequestHandler<RefreshCommand, AuthResponse>
{
    public async Task<AuthResponse> Handle(RefreshCommand request, CancellationToken cancellationToken)
    {
        var now = clock.UtcNow;
        var hash = tokens.HashRefreshToken(request.RefreshToken);

        var stored = await db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, cancellationToken)
            ?? throw new UnauthorizedException("The session is no longer valid.");

        if (stored.IsRevoked)
        {
            // A used token showing up again means it was copied. End every session of that user.
            var siblings = await db.RefreshTokens
                .Where(t => t.UserId == stored.UserId && t.RevokedAt == null)
                .ToListAsync(cancellationToken);
            siblings.ForEach(t => t.Revoke(now));
            await db.SaveChangesAsync(cancellationToken);

            throw new UnauthorizedException("The session is no longer valid.");
        }

        if (!stored.IsActive(now))
            throw new UnauthorizedException("The session has expired. Please sign in again.");

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == stored.UserId && u.IsActive, cancellationToken)
            ?? throw new UnauthorizedException("The session is no longer valid.");

        var response = sessions.StartSession(user);
        stored.Revoke(now, tokens.HashRefreshToken(response.RefreshToken));
        await db.SaveChangesAsync(cancellationToken);

        return response;
    }
}
