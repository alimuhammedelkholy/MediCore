using MediCore.Domain.Common;
using MediCore.Domain.Departments;
using MediCore.Domain.Exceptions;

namespace MediCore.Domain.Doctors;

public sealed class Doctor : AuditableEntity, IAggregateRoot, ISoftDelete
{
    private Doctor()
    {
        // Required by EF Core.
    }

    public string FirstName { get; private set; } = string.Empty;
    public string LastName { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string Phone { get; private set; } = string.Empty;
    public string Specialty { get; private set; } = string.Empty;
    public string LicenseNumber { get; private set; } = string.Empty;
    public Guid DepartmentId { get; private set; }
    public decimal ConsultationFee { get; private set; }
    public string? Bio { get; private set; }
    public bool IsActive { get; private set; } = true;

    public Department Department { get; private set; } = null!;

    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public string? DeletedBy { get; set; }

    public string FullName => $"Dr. {FirstName} {LastName}";

    public static Doctor Create(
        string firstName, string lastName, string email, string phone, string specialty,
        string licenseNumber, Guid departmentId, decimal consultationFee, string? bio)
    {
        var doctor = new Doctor();
        doctor.Apply(firstName, lastName, email, phone, specialty, licenseNumber, departmentId, consultationFee, bio);
        return doctor;
    }

    public void Update(
        string firstName, string lastName, string email, string phone, string specialty,
        string licenseNumber, Guid departmentId, decimal consultationFee, string? bio, bool isActive)
    {
        Apply(firstName, lastName, email, phone, specialty, licenseNumber, departmentId, consultationFee, bio);
        IsActive = isActive;
    }

    private void Apply(
        string firstName, string lastName, string email, string phone, string specialty,
        string licenseNumber, Guid departmentId, decimal consultationFee, string? bio)
    {
        if (string.IsNullOrWhiteSpace(firstName) || string.IsNullOrWhiteSpace(lastName))
            throw new DomainException("Doctor.NameRequired", "The doctor's first and last name are required.");
        if (string.IsNullOrWhiteSpace(specialty))
            throw new DomainException("Doctor.SpecialtyRequired", "A specialty is required.");
        if (string.IsNullOrWhiteSpace(licenseNumber))
            throw new DomainException("Doctor.LicenseRequired", "A license number is required.");
        if (departmentId == Guid.Empty)
            throw new DomainException("Doctor.DepartmentRequired", "A department is required.");
        if (consultationFee < 0)
            throw new DomainException("Doctor.InvalidFee", "The consultation fee cannot be negative.");

        FirstName = firstName.Trim();
        LastName = lastName.Trim();
        Email = email.Trim().ToLowerInvariant();
        Phone = phone.Trim();
        Specialty = specialty.Trim();
        LicenseNumber = licenseNumber.Trim().ToUpperInvariant();
        DepartmentId = departmentId;
        ConsultationFee = decimal.Round(consultationFee, 2, MidpointRounding.AwayFromZero);
        Bio = string.IsNullOrWhiteSpace(bio) ? null : bio.Trim();
    }
}
