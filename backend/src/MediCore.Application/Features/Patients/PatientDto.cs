using MediCore.Domain.Patients;

namespace MediCore.Application.Features.Patients;

public sealed record PatientDto(
    Guid Id,
    string FileNumber,
    string FirstName,
    string LastName,
    string FullName,
    DateOnly DateOfBirth,
    int Age,
    Gender Gender,
    string Phone,
    string? Email,
    string? Address,
    string? NationalId,
    string? BloodType,
    string? EmergencyContactName,
    string? EmergencyContactPhone,
    string? Allergies,
    string? Notes,
    bool IsActive,
    DateTime CreatedAt)
{
    public static PatientDto From(Patient p, DateOnly today) => new(
        p.Id, p.FileNumber, p.FirstName, p.LastName, p.FullName, p.DateOfBirth, p.AgeOn(today), p.Gender,
        p.Phone, p.Email, p.Address, p.NationalId, p.BloodType, p.EmergencyContactName,
        p.EmergencyContactPhone, p.Allergies, p.Notes, p.IsActive, p.CreatedAt);
}

public sealed record PatientLookupDto(Guid Id, string FileNumber, string Name);
