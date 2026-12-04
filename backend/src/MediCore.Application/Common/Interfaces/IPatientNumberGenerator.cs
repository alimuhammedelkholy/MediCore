namespace MediCore.Application.Common.Interfaces;

public interface IPatientNumberGenerator
{
    /// <summary>Returns the next file number, for example P-000042. Numbers are never reused.</summary>
    Task<string> NextAsync(CancellationToken cancellationToken);
}
