using Microsoft.EntityFrameworkCore;
using MediCore.Domain.Appointments;

namespace MediCore.Application.Features.Appointments;

public sealed record AppointmentDto(
    Guid Id,
    Guid PatientId,
    string PatientName,
    string PatientFileNumber,
    Guid DoctorId,
    string DoctorName,
    string Specialty,
    string DepartmentName,
    DateTime StartsAt,
    DateTime EndsAt,
    int DurationMinutes,
    AppointmentStatus Status,
    string Reason,
    string? Notes,
    string? CancellationReason)
{
    /// <summary>Expects patient, doctor and the doctor's department to be loaded.</summary>
    public static AppointmentDto From(Appointment a) => new(
        a.Id, a.PatientId, a.Patient.FullName, a.Patient.FileNumber, a.DoctorId, a.Doctor.FullName,
        a.Doctor.Specialty, a.Doctor.Department.Name, a.StartsAt, a.EndsAt, a.DurationMinutes,
        a.Status, a.Reason, a.Notes, a.CancellationReason);
}

internal static class AppointmentQueries
{
    /// <summary>
    /// Appointments keep pointing at doctors and patients that were deleted later, so history stays readable.
    /// IgnoreQueryFilters lets those rows (and their names) through.
    /// </summary>
    public static IQueryable<Appointment> WithPeople(this IQueryable<Appointment> query) =>
        query.IgnoreQueryFilters()
            .Include(a => a.Patient)
            .Include(a => a.Doctor).ThenInclude(d => d.Department);
}
