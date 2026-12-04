using MediCore.Domain.Identity;

namespace MediCore.Application.Features.Auth;

public sealed record CurrentUserDto(
    Guid Id,
    string FullName,
    string Email,
    IReadOnlyList<string> Roles,
    IReadOnlyList<string> Permissions)
{
    public static CurrentUserDto From(User user) =>
        new(user.Id, user.FullName, user.Email, [user.Role.ToString()], Domain.Identity.Permissions.For(user.Role));
}

public sealed record AuthResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresAtUtc,
    CurrentUserDto User);
