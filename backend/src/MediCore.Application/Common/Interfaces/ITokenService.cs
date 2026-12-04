using MediCore.Domain.Identity;

namespace MediCore.Application.Common.Interfaces;

public sealed record AccessToken(string Value, DateTime ExpiresAtUtc);

public interface ITokenService
{
    AccessToken CreateAccessToken(User user);

    /// <summary>A fresh, random, URL-safe refresh token. Store only <see cref="HashRefreshToken"/> of it.</summary>
    string CreateRefreshToken();

    string HashRefreshToken(string refreshToken);
}
