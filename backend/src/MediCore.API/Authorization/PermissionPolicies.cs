using MediCore.Domain.Identity;
using Microsoft.AspNetCore.Authorization;

namespace MediCore.API.Authorization;

public static class PermissionPolicies
{
    /// <summary>
    /// Registers one policy per permission. The policy name is the permission itself, so an action is
    /// protected with [Authorize(Policy = Permissions.PatientsView)].
    /// </summary>
    public static void AddPermissionPolicies(this AuthorizationOptions options)
    {
        foreach (var permission in Permissions.All)
        {
            options.AddPolicy(permission, policy => policy
                .RequireAuthenticatedUser()
                .RequireAssertion(context => HasPermission(context.User, permission)));
        }
    }

    private static bool HasPermission(System.Security.Claims.ClaimsPrincipal user, string permission)
    {
        var roleName = user.FindFirst("role")?.Value;
        return Enum.TryParse<Role>(roleName, out var role) && Permissions.IsGranted(role, permission);
    }
}
