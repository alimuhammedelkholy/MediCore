namespace MediCore.Application.Common;

/// <summary>Switches for the public account endpoints, read from the "Auth" configuration section.</summary>
public sealed record AuthSettings(bool AllowSelfRegistration, bool ExposeResetToken, string FrontendBaseUrl)
{
    public static AuthSettings Default { get; } = new(true, false, "http://localhost:4200");
}
