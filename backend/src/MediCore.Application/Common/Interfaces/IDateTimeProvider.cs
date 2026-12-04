namespace MediCore.Application.Common.Interfaces;

/// <summary>Abstracts the clock so time-dependent rules can be tested.</summary>
public interface IDateTimeProvider
{
    DateTime UtcNow { get; }
}
