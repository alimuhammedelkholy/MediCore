using MediCore.Domain.Identity;

namespace MediCore.Domain.Tests;

public class UserAndPermissionTests
{
    private static readonly DateTime Now = new(2026, 12, 1, 9, 0, 0, DateTimeKind.Utc);

    private static User NewUser() => User.Create("Amira Hassan", " Admin@MediCore.local ", "hash", Role.Admin);

    [Fact]
    public void Create_LowercasesTheEmail()
    {
        Assert.Equal("admin@medicore.local", NewUser().Email);
    }

    [Fact]
    public void FifthFailedLogin_LocksTheAccountForTheLockoutPeriod()
    {
        var user = NewUser();

        for (var i = 0; i < 5; i++)
            user.RegisterFailedLogin(Now, 5, TimeSpan.FromMinutes(15));

        Assert.True(user.IsLockedOut(Now.AddMinutes(14)));
        Assert.False(user.IsLockedOut(Now.AddMinutes(16)));
    }

    [Fact]
    public void FewerFailuresThanTheLimit_DoNotLock()
    {
        var user = NewUser();

        for (var i = 0; i < 4; i++)
            user.RegisterFailedLogin(Now, 5, TimeSpan.FromMinutes(15));

        Assert.False(user.IsLockedOut(Now));
    }

    [Fact]
    public void SuccessfulLogin_ClearsFailuresAndLock()
    {
        var user = NewUser();
        for (var i = 0; i < 5; i++)
            user.RegisterFailedLogin(Now, 5, TimeSpan.FromMinutes(15));

        user.RegisterSuccessfulLogin(Now.AddMinutes(20));

        Assert.False(user.IsLockedOut(Now.AddMinutes(20)));
        Assert.Equal(0, user.FailedLoginCount);
        Assert.Equal(Now.AddMinutes(20), user.LastLoginAt);
    }

    [Fact]
    public void Admin_HasEveryPermission()
    {
        Assert.Equal(Permissions.All.Count, Permissions.For(Role.Admin).Count);
    }

    [Fact]
    public void Receptionist_CanManagePatientsButNotDoctors()
    {
        Assert.True(Permissions.IsGranted(Role.Receptionist, Permissions.PatientsManage));
        Assert.False(Permissions.IsGranted(Role.Receptionist, Permissions.DoctorsManage));
    }

    [Fact]
    public void Doctor_CanViewPatientsButNotEditThem()
    {
        Assert.True(Permissions.IsGranted(Role.Doctor, Permissions.PatientsView));
        Assert.False(Permissions.IsGranted(Role.Doctor, Permissions.PatientsManage));
        Assert.True(Permissions.IsGranted(Role.Doctor, Permissions.AppointmentsManage));
    }

    [Fact]
    public void RefreshToken_IsInactiveOnceRevokedOrExpired()
    {
        var token = RefreshToken.Issue(Guid.NewGuid(), "hash", Now, TimeSpan.FromDays(7));

        Assert.True(token.IsActive(Now.AddDays(1)));
        Assert.False(token.IsActive(Now.AddDays(8)));

        token.Revoke(Now.AddDays(2));

        Assert.False(token.IsActive(Now.AddDays(3)));
        Assert.True(token.IsRevoked);
    }
}

public class PasswordResetTests
{
    private static readonly DateTime Now = new(2026, 12, 1, 9, 0, 0, DateTimeKind.Utc);

    private static User NewUser() => User.Create("Amira Hassan", "admin@medicore.local", "old-hash", Role.Admin);

    [Fact]
    public void ResetToken_IsValidOnlyForTheSameHashBeforeItExpires()
    {
        var user = NewUser();
        user.StartPasswordReset("hash-1", Now, TimeSpan.FromMinutes(30));

        Assert.True(user.IsPasswordResetTokenValid("hash-1", Now.AddMinutes(29)));
        Assert.False(user.IsPasswordResetTokenValid("hash-1", Now.AddMinutes(31)));
        Assert.False(user.IsPasswordResetTokenValid("other", Now.AddMinutes(1)));
    }

    [Fact]
    public void WithoutAResetRequest_NoTokenIsValid()
    {
        Assert.False(NewUser().IsPasswordResetTokenValid("anything", Now));
    }

    [Fact]
    public void ChangePassword_ClearsTheResetTokenAndTheLockout()
    {
        var user = NewUser();
        user.StartPasswordReset("hash-1", Now, TimeSpan.FromMinutes(30));
        for (var i = 0; i < 5; i++)
            user.RegisterFailedLogin(Now, 5, TimeSpan.FromMinutes(15));

        user.ChangePassword("new-hash");

        Assert.Equal("new-hash", user.PasswordHash);
        Assert.False(user.IsPasswordResetTokenValid("hash-1", Now));
        Assert.False(user.IsLockedOut(Now));
    }
}
