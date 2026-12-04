namespace MediCore.Application.Common.Exceptions;

/// <summary>The user is authenticated but not allowed to access this resource.</summary>
public class ForbiddenException : Exception
{
    public ForbiddenException(string message = "You do not have access to this resource.") : base(message)
    {
    }
}
