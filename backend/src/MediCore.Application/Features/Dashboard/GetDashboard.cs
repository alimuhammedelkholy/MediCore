using MediatR;
using MediCore.Application.Common.Interfaces;
using MediCore.Application.Features.Appointments;
using MediCore.Domain.Appointments;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Dashboard;

public sealed record StatusCountDto(AppointmentStatus Status, int Count);

public sealed record DayCountDto(DateOnly Date, int Count);

public sealed record RecentPatientDto(Guid Id, string FileNumber, string FullName, DateTime CreatedAt);

public sealed record DashboardDto(
    int TotalPatients,
    int TotalDoctors,
    int TotalDepartments,
    int TodaysAppointments,
    int UpcomingAppointments,
    IReadOnlyList<StatusCountDto> AppointmentsByStatus,
    IReadOnlyList<DayCountDto> AppointmentsNext7Days,
    IReadOnlyList<AppointmentDto> TodaysSchedule,
    IReadOnlyList<RecentPatientDto> RecentPatients);

public sealed record GetDashboardQuery : IRequest<DashboardDto>;

public sealed class GetDashboardQueryHandler(IAppDbContext db, IDateTimeProvider clock)
    : IRequestHandler<GetDashboardQuery, DashboardDto>
{
    private const int ScheduleSize = 10;
    private const int RecentPatientCount = 5;

    public async Task<DashboardDto> Handle(GetDashboardQuery request, CancellationToken cancellationToken)
    {
        var now = clock.UtcNow;
        var todayStart = now.Date;
        var tomorrowStart = todayStart.AddDays(1);
        var weekEnd = todayStart.AddDays(7);

        var totalPatients = await db.Patients.CountAsync(cancellationToken);
        var totalDoctors = await db.Doctors.CountAsync(cancellationToken);
        var totalDepartments = await db.Departments.CountAsync(cancellationToken);

        var todaysAppointments = await db.Appointments.CountAsync(
            a => a.StartsAt >= todayStart && a.StartsAt < tomorrowStart && a.Status != AppointmentStatus.Cancelled,
            cancellationToken);

        var upcomingAppointments = await db.Appointments.CountAsync(
            a => a.StartsAt >= now &&
                 (a.Status == AppointmentStatus.Scheduled || a.Status == AppointmentStatus.Confirmed),
            cancellationToken);

        var statusCounts = await db.Appointments
            .GroupBy(a => a.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var byStatus = Enum.GetValues<AppointmentStatus>()
            .Select(status => new StatusCountDto(status, statusCounts.FirstOrDefault(c => c.Status == status)?.Count ?? 0))
            .ToList();

        var weekStarts = await db.Appointments
            .Where(a => a.StartsAt >= todayStart && a.StartsAt < weekEnd && a.Status != AppointmentStatus.Cancelled)
            .Select(a => a.StartsAt)
            .ToListAsync(cancellationToken);

        var next7Days = Enumerable.Range(0, 7)
            .Select(offset => todayStart.AddDays(offset))
            .Select(day => new DayCountDto(DateOnly.FromDateTime(day), weekStarts.Count(s => s.Date == day)))
            .ToList();

        var schedule = await db.Appointments.AsNoTracking().WithPeople()
            .Where(a => a.StartsAt >= todayStart && a.StartsAt < tomorrowStart && a.Status != AppointmentStatus.Cancelled)
            .OrderBy(a => a.StartsAt)
            .Take(ScheduleSize)
            .ToListAsync(cancellationToken);

        var recentPatients = await db.Patients.AsNoTracking()
            .OrderByDescending(p => p.CreatedAt)
            .Take(RecentPatientCount)
            .ToListAsync(cancellationToken);

        return new DashboardDto(
            totalPatients, totalDoctors, totalDepartments, todaysAppointments, upcomingAppointments,
            byStatus,
            next7Days,
            schedule.Select(AppointmentDto.From).ToList(),
            recentPatients.Select(p => new RecentPatientDto(p.Id, p.FileNumber, p.FullName, p.CreatedAt)).ToList());
    }
}
