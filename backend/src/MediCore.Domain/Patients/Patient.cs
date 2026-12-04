using MediCore.Domain.Common;
using MediCore.Domain.Exceptions;

namespace MediCore.Domain.Patients;

public sealed class Patient : AuditableEntity, IAggregateRoot, ISoftDelete
{
    private Patient()
    {
        // Required by EF Core.
    }

    /// <summary>Human-friendly record number such as P-000042, assigned once when the patient is registered.</summary>
    public string FileNumber { get; private set; } = string.Empty;
    public string FirstName { get; private set; } = string.Empty;
    public string LastName { get; private set; } = string.Empty;
    public DateOnly DateOfBirth { get; private set; }
    public Gender Gender { get; private set; }
    public string Phone { get; private set; } = string.Empty;
    public string? Email { get; private set; }
    public string? Address { get; private set; }
    public string? NationalId { get; private set; }
    public string? BloodType { get; private set; }
    public string? EmergencyContactName { get; private set; }
    public string? EmergencyContactPhone { get; private set; }
    public string? Allergies { get; private set; }
    public string? Notes { get; private set; }
    public bool IsActive { get; private set; } = true;

    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public string? DeletedBy { get; set; }

    public string FullName => $"{FirstName} {LastName}";

    public int AgeOn(DateOnly today)
    {
        var age = today.Year - DateOfBirth.Year;
        if (DateOfBirth.AddYears(age) > today)
            age--;
        return Math.Max(age, 0);
    }

    public static Patient Register(string fileNumber, PatientDetails details, DateOnly today)
    {
        if (string.IsNullOrWhiteSpace(fileNumber))
            throw new DomainException("Patient.FileNumberRequired", "A file number is required.");

        var patient = new Patient { FileNumber = fileNumber.Trim().ToUpperInvariant() };
        patient.Apply(details, today);
        return patient;
    }

    public void Update(PatientDetails details, bool isActive, DateOnly today)
    {
        Apply(details, today);
        IsActive = isActive;
    }

    private void Apply(PatientDetails d, DateOnly today)
    {
        if (string.IsNullOrWhiteSpace(d.FirstName) || string.IsNullOrWhiteSpace(d.LastName))
            throw new DomainException("Patient.NameRequired", "The patient's first and last name are required.");
        if (string.IsNullOrWhiteSpace(d.Phone))
            throw new DomainException("Patient.PhoneRequired", "A phone number is required.");
        if (d.DateOfBirth > today)
            throw new DomainException("Patient.BirthDateInFuture", "The date of birth cannot be in the future.");
        if (!BloodTypes.IsValid(d.BloodType))
            throw new DomainException("Patient.InvalidBloodType", "Choose a valid blood type.");

        FirstName = d.FirstName.Trim();
        LastName = d.LastName.Trim();
        DateOfBirth = d.DateOfBirth;
        Gender = d.Gender;
        Phone = d.Phone.Trim();
        Email = Clean(d.Email)?.ToLowerInvariant();
        Address = Clean(d.Address);
        NationalId = Clean(d.NationalId);
        BloodType = Clean(d.BloodType);
        EmergencyContactName = Clean(d.EmergencyContactName);
        EmergencyContactPhone = Clean(d.EmergencyContactPhone);
        Allergies = Clean(d.Allergies);
        Notes = Clean(d.Notes);
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

/// <summary>The editable part of a patient record, passed around as one unit instead of a dozen arguments.</summary>
public sealed record PatientDetails(
    string FirstName,
    string LastName,
    DateOnly DateOfBirth,
    Gender Gender,
    string Phone,
    string? Email,
    string? Address,
    string? NationalId,
    string? BloodType,
    string? EmergencyContactName,
    string? EmergencyContactPhone,
    string? Allergies,
    string? Notes);
