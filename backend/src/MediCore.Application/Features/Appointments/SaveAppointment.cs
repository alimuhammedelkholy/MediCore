using System.Text.Json.Serialization;
using FluentValidation;
using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Extensions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Appointments;
using MediCore.Domain.Doctors;
using MediCore.Domain.Exceptions;
using MediCore.Domain.Patients;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Appointments;

public abstract record SaveAppointmentRequest
{
    public Guid PatientId { get; init; }
    public Guid DoctorId { get; init; }
    public DateTime StartsAt { get; init; }
    public int DurationMinutes { get; init; } = 30;
    public string Reason { get; init; } = string.Empty;
    public string? Notes { get; init; }
}

public sealed record CreateAppointmentCommand : SaveAppointmentRequest, IRequest<AppointmentDto>;

public sealed record UpdateAppointmentCommand : SaveAppointmentRequest, IRequest<AppointmentDto>
{
    /// <summary>Comes from the URL, never from the request body.</summary>
    [JsonIgnore]
    public Guid Id { get; init; }
}

public sealed class SaveAppointmentRequestValidator : AbstractValidator<SaveAppointmentRequest>
{
    public SaveAppointmentRequestValidator()
    {
        RuleFor(x => x.PatientId).NotEmpty();
        RuleFor(x => x.DoctorId).NotEmpty();
        RuleFor(x => x.StartsAt).NotEmpty();
        RuleFor(x => x.DurationMinutes)
            .InclusiveBetween(Appointment.MinDurationMinutes, Appointment.MaxDurationMinutes);
        RuleFor(x => x.Reason).NotEmpty().MaximumLength(300);
        RuleFor(x => x.Notes).MaximumLength(2000);
    }
}

public sealed class CreateAppointmentCommandValidator : AbstractValidator<CreateAppointmentCommand>
{
    public CreateAppointmentCommandValidator() => Include(new SaveAppointmentRequestValidator());
}

public sealed class UpdateAppointmentCommandValidator : AbstractValidator<UpdateAppointmentCommand>
{
    public UpdateAppointmentCommandValidator() => Include(new SaveAppointmentRequestValidator());
}

/// <summary>Checks shared by booking and rescheduling.</summary>
internal static class BookingRules
{
    public static async Task EnsurePeopleAreAvailableAsync(
        IAppDbContext db, Guid patientId, Guid doctorId, CancellationToken ct)
    {
        var patient = await db.Patients.AsNoTracking().FirstOrDefaultAsync(p => p.Id == patientId, ct)
            ?? throw new NotFoundException(nameof(Patient), patientId);
        if (!patient.IsActive)
            throw new DomainException("Appointment.PatientInactive", "This patient is inactive and cannot be booked.");

        var doctor = await db.Doctors.AsNoTracking().FirstOrDefaultAsync(d => d.Id == doctorId, ct)
            ?? throw new NotFoundException(nameof(Doctor), doctorId);
        if (!doctor.IsActive)
            throw new DomainException("Appointment.DoctorInactive", "This doctor is inactive and cannot be booked.");
    }

    public static async Task EnsureDoctorIsFreeAsync(
        IAppDbContext db, Guid doctorId, DateTime startsAt, DateTime endsAt, Guid? ignoreAppointmentId, CancellationToken ct)
    {
        var busy = await db.Appointments.AsNoTracking().AnyAsync(a =>
            a.DoctorId == doctorId &&
            a.Id != ignoreAppointmentId &&
            (a.Status == AppointmentStatus.Scheduled || a.Status == AppointmentStatus.Confirmed) &&
            a.StartsAt < endsAt && a.EndsAt > startsAt, ct);

        if (busy)
            throw new DomainException("Appointment.DoctorBusy", "The doctor already has an appointment at that time.");
    }
}

public sealed class CreateAppointmentCommandHandler(IAppDbContext db, IDateTimeProvider clock)
    : IRequestHandler<CreateAppointmentCommand, AppointmentDto>
{
    public async Task<AppointmentDto> Handle(CreateAppointmentCommand request, CancellationToken cancellationToken)
    {
        var startsAt = request.StartsAt.ToUtc();

        // Build the appointment first so the "must be in the future" rule is reported before anything else.
        var appointment = Appointment.Schedule(
            request.PatientId, request.DoctorId, startsAt, request.DurationMinutes,
            request.Reason, request.Notes, clock.UtcNow);

        await BookingRules.EnsurePeopleAreAvailableAsync(db, request.PatientId, request.DoctorId, cancellationToken);
        await BookingRules.EnsureDoctorIsFreeAsync(
            db, request.DoctorId, appointment.StartsAt, appointment.EndsAt, null, cancellationToken);

        db.Appointments.Add(appointment);
        await db.SaveChangesAsync(cancellationToken);

        return await AppointmentLoader.LoadAsync(db, appointment.Id, cancellationToken);
    }
}

public sealed class UpdateAppointmentCommandHandler(IAppDbContext db, IDateTimeProvider clock)
    : IRequestHandler<UpdateAppointmentCommand, AppointmentDto>
{
    public async Task<AppointmentDto> Handle(UpdateAppointmentCommand request, CancellationToken cancellationToken)
    {
        var appointment = await db.Appointments.FirstOrDefaultAsync(a => a.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Appointment), request.Id);

        appointment.Reschedule(
            request.PatientId, request.DoctorId, request.StartsAt.ToUtc(), request.DurationMinutes,
            request.Reason, request.Notes, clock.UtcNow);

        await BookingRules.EnsurePeopleAreAvailableAsync(db, request.PatientId, request.DoctorId, cancellationToken);
        await BookingRules.EnsureDoctorIsFreeAsync(
            db, request.DoctorId, appointment.StartsAt, appointment.EndsAt, appointment.Id, cancellationToken);

        await db.SaveChangesAsync(cancellationToken);

        return await AppointmentLoader.LoadAsync(db, appointment.Id, cancellationToken);
    }
}

internal static class AppointmentLoader
{
    public static async Task<AppointmentDto> LoadAsync(IAppDbContext db, Guid id, CancellationToken ct)
    {
        var appointment = await db.Appointments.AsNoTracking().WithPeople().FirstAsync(a => a.Id == id, ct);
        return AppointmentDto.From(appointment);
    }
}
