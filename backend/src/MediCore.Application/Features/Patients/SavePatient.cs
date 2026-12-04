using System.Text.Json.Serialization;
using FluentValidation;
using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Patients;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Patients;

public abstract record SavePatientRequest
{
    public string FirstName { get; init; } = string.Empty;
    public string LastName { get; init; } = string.Empty;
    public DateOnly DateOfBirth { get; init; }
    public Gender Gender { get; init; }
    public string Phone { get; init; } = string.Empty;
    public string? Email { get; init; }
    public string? Address { get; init; }
    public string? NationalId { get; init; }
    public string? BloodType { get; init; }
    public string? EmergencyContactName { get; init; }
    public string? EmergencyContactPhone { get; init; }
    public string? Allergies { get; init; }
    public string? Notes { get; init; }

    internal PatientDetails ToDetails() => new(
        FirstName, LastName, DateOfBirth, Gender, Phone, Email, Address, NationalId, BloodType,
        EmergencyContactName, EmergencyContactPhone, Allergies, Notes);
}

public sealed record CreatePatientCommand : SavePatientRequest, IRequest<PatientDto>;

public sealed record UpdatePatientCommand : SavePatientRequest, IRequest<PatientDto>
{
    /// <summary>Comes from the URL, never from the request body.</summary>
    [JsonIgnore]
    public Guid Id { get; init; }

    public bool IsActive { get; init; } = true;
}

public sealed class SavePatientRequestValidator : AbstractValidator<SavePatientRequest>
{
    public SavePatientRequestValidator(IDateTimeProvider clock)
    {
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(60);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(60);
        RuleFor(x => x.DateOfBirth)
            .Must(date => date != default && date.Year >= 1900)
            .WithMessage("Enter a valid date of birth.")
            .Must(date => date <= DateOnly.FromDateTime(clock.UtcNow))
            .WithMessage("The date of birth cannot be in the future.");
        RuleFor(x => x.Gender).IsInEnum();
        RuleFor(x => x.Phone).NotEmpty().MaximumLength(30);
        RuleFor(x => x.Email).EmailAddress().MaximumLength(256).When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Address).MaximumLength(300);
        RuleFor(x => x.NationalId).MaximumLength(30);
        RuleFor(x => x.BloodType).Must(BloodTypes.IsValid).WithMessage("Choose a valid blood type.");
        RuleFor(x => x.EmergencyContactName).MaximumLength(120);
        RuleFor(x => x.EmergencyContactPhone).MaximumLength(30);
        RuleFor(x => x.Allergies).MaximumLength(500);
        RuleFor(x => x.Notes).MaximumLength(2000);
    }
}

public sealed class CreatePatientCommandValidator : AbstractValidator<CreatePatientCommand>
{
    public CreatePatientCommandValidator(IDateTimeProvider clock) => Include(new SavePatientRequestValidator(clock));
}

public sealed class UpdatePatientCommandValidator : AbstractValidator<UpdatePatientCommand>
{
    public UpdatePatientCommandValidator(IDateTimeProvider clock) => Include(new SavePatientRequestValidator(clock));
}

internal static class PatientRules
{
    public static async Task EnsureNationalIdIsFreeAsync(
        IAppDbContext db, string? nationalId, Guid? currentPatientId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(nationalId))
            return;

        var id = nationalId.Trim();
        var taken = await db.Patients.AsNoTracking()
            .AnyAsync(p => p.Id != currentPatientId && p.NationalId == id, ct);

        if (taken)
            throw new ConflictException("Another patient is already registered with this national ID.");
    }
}

public sealed class CreatePatientCommandHandler(
    IAppDbContext db, IPatientNumberGenerator numbers, IDateTimeProvider clock)
    : IRequestHandler<CreatePatientCommand, PatientDto>
{
    public async Task<PatientDto> Handle(CreatePatientCommand request, CancellationToken cancellationToken)
    {
        await PatientRules.EnsureNationalIdIsFreeAsync(db, request.NationalId, null, cancellationToken);

        var today = DateOnly.FromDateTime(clock.UtcNow);
        var fileNumber = await numbers.NextAsync(cancellationToken);
        var patient = Patient.Register(fileNumber, request.ToDetails(), today);

        db.Patients.Add(patient);
        await db.SaveChangesAsync(cancellationToken);

        return PatientDto.From(patient, today);
    }
}

public sealed class UpdatePatientCommandHandler(IAppDbContext db, IDateTimeProvider clock)
    : IRequestHandler<UpdatePatientCommand, PatientDto>
{
    public async Task<PatientDto> Handle(UpdatePatientCommand request, CancellationToken cancellationToken)
    {
        var patient = await db.Patients.FirstOrDefaultAsync(p => p.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Patient), request.Id);

        await PatientRules.EnsureNationalIdIsFreeAsync(db, request.NationalId, patient.Id, cancellationToken);

        var today = DateOnly.FromDateTime(clock.UtcNow);
        patient.Update(request.ToDetails(), request.IsActive, today);
        await db.SaveChangesAsync(cancellationToken);

        return PatientDto.From(patient, today);
    }
}
