using MediCore.Domain.Common;
using MediCore.Domain.Doctors;
using MediCore.Domain.Exceptions;
using MediCore.Domain.Patients;

namespace MediCore.Domain.Appointments;

public sealed class Appointment : AuditableEntity, IAggregateRoot
{
    public const int MinDurationMinutes = 10;
    public const int MaxDurationMinutes = 240;

    private Appointment()
    {
        // Required by EF Core.
    }

    public Guid PatientId { get; private set; }
    public Guid DoctorId { get; private set; }
    public DateTime StartsAt { get; private set; }

    /// <summary>Stored (not computed) so the database can check for overlapping bookings.</summary>
    public DateTime EndsAt { get; private set; }
    public int DurationMinutes { get; private set; }
    public AppointmentStatus Status { get; private set; } = AppointmentStatus.Scheduled;
    public string Reason { get; private set; } = string.Empty;
    public string? Notes { get; private set; }
    public string? CancellationReason { get; private set; }

    public Patient Patient { get; private set; } = null!;
    public Doctor Doctor { get; private set; } = null!;

    public bool IsOpen => Status is AppointmentStatus.Scheduled or AppointmentStatus.Confirmed;

    /// <param name="bookedAtUtc">The moment the booking is made; the visit must start after it.</param>
    public static Appointment Schedule(
        Guid patientId, Guid doctorId, DateTime startsAtUtc, int durationMinutes,
        string reason, string? notes, DateTime bookedAtUtc)
    {
        var appointment = new Appointment();
        appointment.Apply(patientId, doctorId, startsAtUtc, durationMinutes, reason, notes, bookedAtUtc);
        return appointment;
    }

    public void Reschedule(
        Guid patientId, Guid doctorId, DateTime startsAtUtc, int durationMinutes,
        string reason, string? notes, DateTime nowUtc)
    {
        if (!IsOpen)
            throw InvalidTransition("edited");

        Apply(patientId, doctorId, startsAtUtc, durationMinutes, reason, notes, nowUtc);
    }

    public void Confirm()
    {
        if (Status != AppointmentStatus.Scheduled)
            throw InvalidTransition("confirmed");

        Status = AppointmentStatus.Confirmed;
    }

    public void Complete()
    {
        if (!IsOpen)
            throw InvalidTransition("completed");

        Status = AppointmentStatus.Completed;
    }

    public void MarkNoShow()
    {
        if (!IsOpen)
            throw InvalidTransition("marked as a no-show");

        Status = AppointmentStatus.NoShow;
    }

    public void Cancel(string reason)
    {
        if (!IsOpen)
            throw InvalidTransition("cancelled");
        if (string.IsNullOrWhiteSpace(reason))
            throw new DomainException("Appointment.CancellationReasonRequired", "Please give a reason for cancelling.");

        Status = AppointmentStatus.Cancelled;
        CancellationReason = reason.Trim();
    }

    private void Apply(
        Guid patientId, Guid doctorId, DateTime startsAtUtc, int durationMinutes,
        string reason, string? notes, DateTime nowUtc)
    {
        if (patientId == Guid.Empty || doctorId == Guid.Empty)
            throw new DomainException("Appointment.PartiesRequired", "Choose both a patient and a doctor.");
        if (startsAtUtc <= nowUtc)
            throw new DomainException("Appointment.InThePast", "The appointment must start in the future.");
        if (durationMinutes is < MinDurationMinutes or > MaxDurationMinutes)
            throw new DomainException("Appointment.InvalidDuration",
                $"The duration must be between {MinDurationMinutes} and {MaxDurationMinutes} minutes.");
        if (string.IsNullOrWhiteSpace(reason))
            throw new DomainException("Appointment.ReasonRequired", "Please give a reason for the visit.");

        PatientId = patientId;
        DoctorId = doctorId;
        StartsAt = startsAtUtc;
        DurationMinutes = durationMinutes;
        EndsAt = startsAtUtc.AddMinutes(durationMinutes);
        Reason = reason.Trim();
        Notes = string.IsNullOrWhiteSpace(notes) ? null : notes.Trim();
    }

    private DomainException InvalidTransition(string action) =>
        new("Appointment.InvalidTransition", $"A {Status.ToString().ToLowerInvariant()} appointment cannot be {action}.");
}
