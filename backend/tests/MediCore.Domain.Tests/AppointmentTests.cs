using MediCore.Domain.Appointments;
using MediCore.Domain.Exceptions;

namespace MediCore.Domain.Tests;

public class AppointmentTests
{
    private static readonly DateTime Now = new(2026, 12, 1, 9, 0, 0, DateTimeKind.Utc);
    private static readonly Guid PatientId = Guid.NewGuid();
    private static readonly Guid DoctorId = Guid.NewGuid();

    private static Appointment Book(DateTime? startsAt = null, int minutes = 30) =>
        Appointment.Schedule(PatientId, DoctorId, startsAt ?? Now.AddDays(1), minutes, "Check-up", null, Now);

    [Fact]
    public void Schedule_SetsEndTimeFromDuration()
    {
        var start = Now.AddDays(1);

        var appointment = Book(start, 45);

        Assert.Equal(start.AddMinutes(45), appointment.EndsAt);
        Assert.Equal(AppointmentStatus.Scheduled, appointment.Status);
    }

    [Fact]
    public void Schedule_InThePast_Throws()
    {
        var ex = Assert.Throws<DomainException>(() => Book(Now.AddMinutes(-5)));

        Assert.Equal("Appointment.InThePast", ex.Code);
    }

    [Theory]
    [InlineData(5)]
    [InlineData(241)]
    public void Schedule_WithUnreasonableDuration_Throws(int minutes)
    {
        var ex = Assert.Throws<DomainException>(() => Book(minutes: minutes));

        Assert.Equal("Appointment.InvalidDuration", ex.Code);
    }

    [Fact]
    public void Confirm_ThenComplete_Works()
    {
        var appointment = Book();

        appointment.Confirm();
        appointment.Complete();

        Assert.Equal(AppointmentStatus.Completed, appointment.Status);
    }

    [Fact]
    public void Confirm_TwiceIsNotAllowed()
    {
        var appointment = Book();
        appointment.Confirm();

        var ex = Assert.Throws<DomainException>(() => appointment.Confirm());

        Assert.Equal("Appointment.InvalidTransition", ex.Code);
    }

    [Fact]
    public void Cancel_RequiresAReason()
    {
        var appointment = Book();

        var ex = Assert.Throws<DomainException>(() => appointment.Cancel("  "));

        Assert.Equal("Appointment.CancellationReasonRequired", ex.Code);
    }

    [Fact]
    public void Cancel_StoresReasonAndClosesTheAppointment()
    {
        var appointment = Book();

        appointment.Cancel("Patient is travelling");

        Assert.Equal(AppointmentStatus.Cancelled, appointment.Status);
        Assert.Equal("Patient is travelling", appointment.CancellationReason);
        Assert.False(appointment.IsOpen);
    }

    [Fact]
    public void CompletedAppointment_CannotBeRescheduled()
    {
        var appointment = Book();
        appointment.Complete();

        var ex = Assert.Throws<DomainException>(() =>
            appointment.Reschedule(PatientId, DoctorId, Now.AddDays(2), 30, "Follow-up", null, Now));

        Assert.Equal("Appointment.InvalidTransition", ex.Code);
    }

    [Fact]
    public void Reschedule_MovesTheAppointmentAndItsEndTime()
    {
        var appointment = Book();
        var newStart = Now.AddDays(3);

        appointment.Reschedule(PatientId, DoctorId, newStart, 60, "Follow-up", "Bring lab results", Now);

        Assert.Equal(newStart, appointment.StartsAt);
        Assert.Equal(newStart.AddMinutes(60), appointment.EndsAt);
        Assert.Equal("Bring lab results", appointment.Notes);
    }
}
