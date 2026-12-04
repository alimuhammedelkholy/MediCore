using MediatR;
using MediCore.Application.Common.Extensions;
using MediCore.Application.Common.Interfaces;
using MediCore.Application.Common.Models;
using MediCore.Domain.Appointments;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Appointments;

public sealed record ListAppointmentsQuery : PagedQuery, IRequest<PagedResult<AppointmentDto>>
{
    public AppointmentStatus? Status { get; init; }
    public Guid? DoctorId { get; init; }
    public Guid? PatientId { get; init; }

    /// <summary>First day to include (UTC).</summary>
    public DateOnly? From { get; init; }

    /// <summary>Last day to include (UTC), inclusive.</summary>
    public DateOnly? To { get; init; }
}

public sealed class ListAppointmentsQueryHandler(IAppDbContext db)
    : IRequestHandler<ListAppointmentsQuery, PagedResult<AppointmentDto>>
{
    public async Task<PagedResult<AppointmentDto>> Handle(ListAppointmentsQuery request, CancellationToken cancellationToken)
    {
        var query = db.Appointments.AsNoTracking().WithPeople();

        if (request.Status is { } status)
            query = query.Where(a => a.Status == status);

        if (request.DoctorId is { } doctorId)
            query = query.Where(a => a.DoctorId == doctorId);

        if (request.PatientId is { } patientId)
            query = query.Where(a => a.PatientId == patientId);

        if (request.From is { } from)
        {
            var start = from.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(a => a.StartsAt >= start);
        }

        if (request.To is { } to)
        {
            var endExclusive = to.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(a => a.StartsAt < endExclusive);
        }

        if (request.Search.NormalizeSearch() is { } term)
            query = query.Where(a =>
                a.Patient.FirstName.Contains(term) || a.Patient.LastName.Contains(term) ||
                a.Patient.FileNumber.Contains(term) ||
                a.Doctor.FirstName.Contains(term) || a.Doctor.LastName.Contains(term) ||
                a.Reason.Contains(term));

        query = (request.SortBy?.ToLowerInvariant(), request.SortDescending) switch
        {
            ("patient", false) => query.OrderBy(a => a.Patient.LastName).ThenBy(a => a.Patient.FirstName).ThenBy(a => a.StartsAt),
            ("patient", true) => query.OrderByDescending(a => a.Patient.LastName).ThenBy(a => a.Patient.FirstName).ThenBy(a => a.StartsAt),
            ("doctor", false) => query.OrderBy(a => a.Doctor.LastName).ThenBy(a => a.Doctor.FirstName).ThenBy(a => a.StartsAt),
            ("doctor", true) => query.OrderByDescending(a => a.Doctor.LastName).ThenBy(a => a.Doctor.FirstName).ThenBy(a => a.StartsAt),
            ("status", false) => query.OrderBy(a => a.Status).ThenBy(a => a.StartsAt),
            ("status", true) => query.OrderByDescending(a => a.Status).ThenBy(a => a.StartsAt),
            (_, true) => query.OrderByDescending(a => a.StartsAt),
            _ => query.OrderBy(a => a.StartsAt)
        };

        var page = await query.ToPagedResultAsync(request.Page, request.PageSize, cancellationToken);
        return page.Map(AppointmentDto.From);
    }
}
