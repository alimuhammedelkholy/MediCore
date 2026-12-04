namespace MediCore.Application.Common.Exceptions;

/// <summary>Credentials or tokens were missing, wrong or expired.</summary>
public class UnauthorizedException : Exception
{
    public UnauthorizedException(string message = "Authentication failed.") : base(message)
    {
    }
}
