using MediCore.Application.Common;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Identity;

namespace MediCore.Application.Features.Auth;

/// <summary>Creates the access/refresh token pair for a user. The caller saves the context.</summary>
public sealed class AuthSessionService(IAppDbContext db, ITokenService tokens, IDateTimeProvider clock)
{
    public AuthResponse StartSession(User user)
    {
        var accessToken = tokens.CreateAccessToken(user);
        var refreshToken = tokens.CreateRefreshToken();

        db.RefreshTokens.Add(RefreshToken.Issue(
            user.Id, tokens.HashRefreshToken(refreshToken), clock.UtcNow, AuthPolicy.RefreshTokenLifetime));

        return new AuthResponse(accessToken.Value, refreshToken, accessToken.ExpiresAtUtc, CurrentUserDto.From(user));
    }
}
