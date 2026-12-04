using Microsoft.Extensions.Configuration;

namespace MediCore.Infrastructure.Services;

public sealed record JwtOptions(string Issuer, string Audience, string SigningKey, int AccessTokenMinutes)
{
    public const int MinimumKeyLength = 32;

    public static JwtOptions FromConfiguration(IConfiguration configuration)
    {
        var signingKey = configuration["Jwt:SigningKey"];
        if (string.IsNullOrWhiteSpace(signingKey) || signingKey.Length < MinimumKeyLength)
        {
            throw new InvalidOperationException(
                $"Jwt:SigningKey must be set and at least {MinimumKeyLength} characters long. " +
                "Use user-secrets or the Jwt__SigningKey environment variable; never commit a real key.");
        }

        var minutes = int.TryParse(configuration["Jwt:AccessTokenMinutes"], out var parsed) ? parsed : 30;

        return new JwtOptions(
            configuration["Jwt:Issuer"] ?? "MediCore",
            configuration["Jwt:Audience"] ?? "MediCore.Web",
            signingKey,
            minutes);
    }
}
