namespace MediCore.Application.Common.Extensions;

public static class DateTimeExtensions
{
    /// <summary>
    /// Treats values without a time zone as UTC (the API only speaks UTC) and converts local values.
    /// </summary>
    public static DateTime ToUtc(this DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
    };
}
