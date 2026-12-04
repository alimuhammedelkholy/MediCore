using MediCore.Domain.Common;
using MediCore.Domain.Exceptions;

namespace MediCore.Domain.Identity;

public sealed class User : AuditableEntity, IAggregateRoot, ISoftDelete
{
    private User()
    {
        // Required by EF Core.
    }

    public string FullName { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public Role Role { get; private set; }
    public bool IsActive { get; private set; } = true;

    public int FailedLoginCount { get; private set; }
    public DateTime? LockoutEndUtc { get; private set; }
    public DateTime? LastLoginAt { get; private set; }

    /// <summary>Hash of the one-time "forgot password" token; the token itself is never stored.</summary>
    public string? PasswordResetTokenHash { get; private set; }
    public DateTime? PasswordResetExpiresAt { get; private set; }

    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public string? DeletedBy { get; set; }

    public static User Create(string fullName, string email, string passwordHash, Role role)
    {
        if (string.IsNullOrWhiteSpace(fullName))
            throw new DomainException("User.NameRequired", "A full name is required.");
        if (string.IsNullOrWhiteSpace(email))
            throw new DomainException("User.EmailRequired", "An email address is required.");
        if (string.IsNullOrWhiteSpace(passwordHash))
            throw new DomainException("User.PasswordRequired", "A password is required.");

        return new User
        {
            FullName = fullName.Trim(),
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            Role = role
        };
    }

    public bool IsLockedOut(DateTime nowUtc) => LockoutEndUtc is { } end && end > nowUtc;

    public void RegisterFailedLogin(DateTime nowUtc, int maxAttempts, TimeSpan lockoutDuration)
    {
        FailedLoginCount++;

        if (FailedLoginCount >= maxAttempts)
        {
            LockoutEndUtc = nowUtc.Add(lockoutDuration);
            FailedLoginCount = 0;
        }
    }

    public void RegisterSuccessfulLogin(DateTime nowUtc)
    {
        FailedLoginCount = 0;
        LockoutEndUtc = null;
        LastLoginAt = nowUtc;
    }

    public void ChangePassword(string newPasswordHash)
    {
        if (string.IsNullOrWhiteSpace(newPasswordHash))
            throw new DomainException("User.PasswordRequired", "A password is required.");

        PasswordHash = newPasswordHash;
        PasswordResetTokenHash = null;
        PasswordResetExpiresAt = null;

        // A new password also lifts an earlier lockout.
        FailedLoginCount = 0;
        LockoutEndUtc = null;
    }

    public void StartPasswordReset(string tokenHash, DateTime nowUtc, TimeSpan validFor)
    {
        PasswordResetTokenHash = tokenHash;
        PasswordResetExpiresAt = nowUtc.Add(validFor);
    }

    public bool IsPasswordResetTokenValid(string tokenHash, DateTime nowUtc) =>
        PasswordResetTokenHash is not null &&
        PasswordResetExpiresAt is { } expires && expires > nowUtc &&
        string.Equals(PasswordResetTokenHash, tokenHash, StringComparison.Ordinal);

    public void Deactivate() => IsActive = false;

    public void Activate() => IsActive = true;
}
