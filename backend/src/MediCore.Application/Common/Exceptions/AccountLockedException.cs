namespace MediCore.Application.Common.Exceptions;

/// <summary>The account is deactivated or temporarily locked after too many failed sign-ins.</summary>
public class AccountLockedException : Exception
{
    public AccountLockedException(string message) : base(message)
    {
    }
}
