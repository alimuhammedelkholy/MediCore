using System.Text.Json.Serialization;
using FluentValidation;
using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Departments;
using MediCore.Domain.Doctors;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Doctors;

public abstract record SaveDoctorRequest
{
    public string FirstName { get; init; } = string.Empty;
    public string LastName { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string Phone { get; init; } = string.Empty;
    public string Specialty { get; init; } = string.Empty;
    public string LicenseNumber { get; init; } = string.Empty;
    public Guid DepartmentId { get; init; }
    public decimal ConsultationFee { get; init; }
    public string? Bio { get; init; }
}

public sealed record CreateDoctorCommand : SaveDoctorRequest, IRequest<DoctorDto>;

public sealed record UpdateDoctorCommand : SaveDoctorRequest, IRequest<DoctorDto>
{
    /// <summary>Comes from the URL, never from the request body.</summary>
    [JsonIgnore]
    public Guid Id { get; init; }

    public bool IsActive { get; init; } = true;
}

public sealed class SaveDoctorRequestValidator : AbstractValidator<SaveDoctorRequest>
{
    public SaveDoctorRequestValidator()
    {
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(60);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(60);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Phone).NotEmpty().MaximumLength(30);
        RuleFor(x => x.Specialty).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LicenseNumber).NotEmpty().MaximumLength(50);
        RuleFor(x => x.DepartmentId).NotEmpty();
        RuleFor(x => x.ConsultationFee).InclusiveBetween(0, 1_000_000);
        RuleFor(x => x.Bio).MaximumLength(1000);
    }
}

public sealed class CreateDoctorCommandValidator : AbstractValidator<CreateDoctorCommand>
{
    public CreateDoctorCommandValidator() => Include(new SaveDoctorRequestValidator());
}

public sealed class UpdateDoctorCommandValidator : AbstractValidator<UpdateDoctorCommand>
{
    public UpdateDoctorCommandValidator() => Include(new SaveDoctorRequestValidator());
}

internal static class DoctorRules
{
    public static async Task EnsureDepartmentIsUsableAsync(IAppDbContext db, Guid departmentId, CancellationToken ct)
    {
        var department = await db.Departments.AsNoTracking().FirstOrDefaultAsync(d => d.Id == departmentId, ct)
            ?? throw new NotFoundException(nameof(Department), departmentId);

        if (!department.IsActive)
            throw new ConflictException("That department is inactive. Choose an active department.");
    }

    public static async Task EnsureUniqueAsync(
        IAppDbContext db, string licenseNumber, string email, Guid? currentDoctorId, CancellationToken ct)
    {
        var license = licenseNumber.Trim().ToUpperInvariant();
        var mail = email.Trim().ToLowerInvariant();

        var others = db.Doctors.AsNoTracking().Where(d => d.Id != currentDoctorId);

        if (await others.AnyAsync(d => d.LicenseNumber == license, ct))
            throw new ConflictException($"Another doctor already has the license number '{license}'.");

        if (await others.AnyAsync(d => d.Email == mail, ct))
            throw new ConflictException($"Another doctor already uses the email '{mail}'.");
    }
}

public sealed class CreateDoctorCommandHandler(IAppDbContext db) : IRequestHandler<CreateDoctorCommand, DoctorDto>
{
    public async Task<DoctorDto> Handle(CreateDoctorCommand request, CancellationToken cancellationToken)
    {
        await DoctorRules.EnsureDepartmentIsUsableAsync(db, request.DepartmentId, cancellationToken);
        await DoctorRules.EnsureUniqueAsync(db, request.LicenseNumber, request.Email, null, cancellationToken);

        var doctor = Doctor.Create(
            request.FirstName, request.LastName, request.Email, request.Phone, request.Specialty,
            request.LicenseNumber, request.DepartmentId, request.ConsultationFee, request.Bio);

        db.Doctors.Add(doctor);
        await db.SaveChangesAsync(cancellationToken);

        var saved = await db.Doctors.AsNoTracking().Include(d => d.Department)
            .FirstAsync(d => d.Id == doctor.Id, cancellationToken);
        return DoctorDto.From(saved);
    }
}

public sealed class UpdateDoctorCommandHandler(IAppDbContext db) : IRequestHandler<UpdateDoctorCommand, DoctorDto>
{
    public async Task<DoctorDto> Handle(UpdateDoctorCommand request, CancellationToken cancellationToken)
    {
        var doctor = await db.Doctors.FirstOrDefaultAsync(d => d.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Doctor), request.Id);

        if (doctor.DepartmentId != request.DepartmentId)
            await DoctorRules.EnsureDepartmentIsUsableAsync(db, request.DepartmentId, cancellationToken);

        await DoctorRules.EnsureUniqueAsync(db, request.LicenseNumber, request.Email, doctor.Id, cancellationToken);

        doctor.Update(
            request.FirstName, request.LastName, request.Email, request.Phone, request.Specialty,
            request.LicenseNumber, request.DepartmentId, request.ConsultationFee, request.Bio, request.IsActive);

        await db.SaveChangesAsync(cancellationToken);

        var saved = await db.Doctors.AsNoTracking().Include(d => d.Department)
            .FirstAsync(d => d.Id == doctor.Id, cancellationToken);
        return DoctorDto.From(saved);
    }
}
