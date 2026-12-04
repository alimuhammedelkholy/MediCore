using MediatR;
using MediCore.Application.Common.Extensions;
using MediCore.Application.Common.Interfaces;
using MediCore.Application.Common.Models;
using MediCore.Domain.Patients;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Patients;

public sealed record ListPatientsQuery : PagedQuery, IRequest<PagedResult<PatientDto>>
{
    public Gender? Gender { get; init; }
    public bool? IsActive { get; init; }
}

public sealed class ListPatientsQueryHandler(IAppDbContext db, IDateTimeProvider clock)
    : IRequestHandler<ListPatientsQuery, PagedResult<PatientDto>>
{
    public async Task<PagedResult<PatientDto>> Handle(ListPatientsQuery request, CancellationToken cancellationToken)
    {
        var query = db.Patients.AsNoTracking();

        if (request.Gender is { } gender)
            query = query.Where(p => p.Gender == gender);

        if (request.IsActive is { } isActive)
            query = query.Where(p => p.IsActive == isActive);

        if (request.Search.NormalizeSearch() is { } term)
            query = query.Where(p =>
                p.FirstName.Contains(term) || p.LastName.Contains(term) || p.FileNumber.Contains(term) ||
                p.Phone.Contains(term) || (p.NationalId != null && p.NationalId.Contains(term)));

        query = (request.SortBy?.ToLowerInvariant(), request.SortDescending) switch
        {
            ("filenumber", false) => query.OrderBy(p => p.FileNumber),
            ("filenumber", true) => query.OrderByDescending(p => p.FileNumber),
            // Older people have earlier birth dates, so age order is the reverse of date order.
            ("age", false) => query.OrderByDescending(p => p.DateOfBirth).ThenBy(p => p.LastName),
            ("age", true) => query.OrderBy(p => p.DateOfBirth).ThenBy(p => p.LastName),
            ("created", false) => query.OrderBy(p => p.CreatedAt),
            ("created", true) => query.OrderByDescending(p => p.CreatedAt),
            (_, true) => query.OrderByDescending(p => p.LastName).ThenByDescending(p => p.FirstName),
            _ => query.OrderBy(p => p.LastName).ThenBy(p => p.FirstName)
        };

        var page = await query.ToPagedResultAsync(request.Page, request.PageSize, cancellationToken);
        var today = DateOnly.FromDateTime(clock.UtcNow);

        return page.Map(p => PatientDto.From(p, today));
    }
}
