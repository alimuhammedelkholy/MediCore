namespace MediCore.Domain.Patients;

public static class BloodTypes
{
    public static IReadOnlyList<string> All { get; } = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

    public static bool IsValid(string? value) => value is null || All.Contains(value);
}
