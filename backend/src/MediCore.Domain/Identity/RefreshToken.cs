using MediCore.Domain.Common;

namespace MediCore.Domain.Identity;

/// <summary>
/// A long-lived login token. Only its hash is stored, so a leaked database cannot be used to sign in.
/// Each token is single use: refreshing replaces it with a new one.
/// </summary>
public sealed class RefreshToken : BaseEntity
{
    private RefreshToken()
    {
        // Required by EF Core.
    }

    public Guid UserId { get; private set; }
    public string TokenHash { get; private set; } = string.Empty;
    public DateTime CreatedAt { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public DateTime? RevokedAt { get; private set; }
    public string? ReplacedByHash { get; private set; }

    public static RefreshToken Issue(Guid userId, string tokenHash, DateTime nowUtc, TimeSpan lifetime) => new()
    {
        UserId = userId,
        TokenHash = tokenHash,
        CreatedAt = nowUtc,
        ExpiresAt = nowUtc.Add(lifetime)
    };

    public bool IsRevoked => RevokedAt is not null;

    public bool IsActive(DateTime nowUtc) => !IsRevoked && ExpiresAt > nowUtc;

    public void Revoke(DateTime nowUtc, string? replacedByHash = null)
    {
        RevokedAt ??= nowUtc;
        ReplacedByHash = replacedByHash;
    }
}
