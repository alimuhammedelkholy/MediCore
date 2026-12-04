namespace MediCore.Application.Common.Exceptions;

/// <summary>The request conflicts with the current state (for example a duplicate code).</summary>
public class ConflictException : Exception
{
    public ConflictException(string message) : base(message)
    {
    }
}
