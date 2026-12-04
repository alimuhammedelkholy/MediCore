using MediCore.Domain.Doctors;

namespace MediCore.Application.Features.Doctors;

public sealed record DoctorDto(
    Guid Id,
    string FirstName,
    string LastName,
    string FullName,
    string Email,
    string Phone,
    string Specialty,
    string LicenseNumber,
    Guid DepartmentId,
    string DepartmentName,
    decimal ConsultationFee,
    string? Bio,
    bool IsActive)
{
    /// <summary>Expects the doctor to be loaded together with its department.</summary>
    public static DoctorDto From(Doctor doctor) => new(
        doctor.Id, doctor.FirstName, doctor.LastName, doctor.FullName, doctor.Email, doctor.Phone,
        doctor.Specialty, doctor.LicenseNumber, doctor.DepartmentId, doctor.Department.Name,
        doctor.ConsultationFee, doctor.Bio, doctor.IsActive);
}

public sealed record DoctorLookupDto(Guid Id, string Name, string Specialty);
