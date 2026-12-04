using System.IdentityModel.Tokens.Jwt;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Identity;
using MediCore.Infrastructure.Services;

namespace MediCore.Infrastructure.Tests;

public class SecurityServiceTests
{
    private sealed class FixedClock(DateTime now) : IDateTimeProvider
    {
        public DateTime UtcNow => now;
    }

    private static readonly JwtOptions Options =
        new("MediCore", "MediCore.Web", "unit-test-signing-key-with-more-than-32-chars", 30);

    [Fact]
    public void PasswordHasher_AcceptsTheRightPasswordOnly()
    {
        var hasher = new PasswordHasher();

        var hash = hasher.Hash("Admin#12345");

        Assert.True(hasher.Verify(hash, "Admin#12345"));
        Assert.False(hasher.Verify(hash, "admin#12345"));
    }

    [Fact]
    public void PasswordHasher_SaltsEveryHash()
    {
        var hasher = new PasswordHasher();

        Assert.NotEqual(hasher.Hash("same"), hasher.Hash("same"));
    }

    [Theory]
    [InlineData("")]
    [InlineData("not-a-hash")]
    [InlineData("v1.abc.def.ghi")]
    public void PasswordHasher_RejectsMalformedHashesInsteadOfThrowing(string stored)
    {
        Assert.False(new PasswordHasher().Verify(stored, "anything"));
    }

    [Fact]
    public void AccessToken_CarriesIdentityAndRole_AndExpiresInThirtyMinutes()
    {
        var now = new DateTime(2026, 12, 1, 9, 0, 0, DateTimeKind.Utc);
        var user = User.Create("Youssef Nabil", "reception@medicore.local", "hash", Role.Receptionist);
        var service = new TokenService(Options, new FixedClock(now));

        var token = service.CreateAccessToken(user);
        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(token.Value);

        Assert.Equal(now.AddMinutes(30), token.ExpiresAtUtc);
        Assert.Equal(user.Id.ToString(), jwt.Subject);
        Assert.Equal("Receptionist", jwt.Claims.First(c => c.Type == "role").Value);
        Assert.Equal("reception@medicore.local", jwt.Claims.First(c => c.Type == "name").Value);
    }

    [Fact]
    public void RefreshTokens_AreUniqueAndHashedConsistently()
    {
        var service = new TokenService(Options, new FixedClock(DateTime.UtcNow));

        var first = service.CreateRefreshToken();
        var second = service.CreateRefreshToken();

        Assert.NotEqual(first, second);
        Assert.Equal(service.HashRefreshToken(first), service.HashRefreshToken(first));
        Assert.NotEqual(first, service.HashRefreshToken(first));
    }
}
