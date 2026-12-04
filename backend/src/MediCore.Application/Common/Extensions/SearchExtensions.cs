namespace MediCore.Application.Common.Extensions;

public static class SearchExtensions
{
    /// <summary>Trims the search box text and returns null when there is nothing to search for.</summary>
    public static string? NormalizeSearch(this string? search) =>
        string.IsNullOrWhiteSpace(search) ? null : search.Trim();
}
