namespace MediCore.Domain.Exceptions;

/// <summary>
/// Thrown when a business rule is violated. The Code is stable so clients can react to it.
/// </summary>
public class DomainException : Exception
{
    public string Code { get; }

    public DomainException(string code, string message) : base(message)
    {
        Code = code;
    }
}
