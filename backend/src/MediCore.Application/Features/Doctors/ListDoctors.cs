using MediatR;
using MediCore.Application.Common.Extensions;
using MediCore.Application.Common.Interfaces;
using MediCore.Application.Common.Models;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Doctors;

public sealed record ListDoctorsQuery : PagedQuery, IRequest<PagedResult<DoctorDto>>
{
    public Guid? DepartmentId { get; init; }
    public bool? IsActive { get; init; }
}

public sealed class ListDoctorsQueryHandler(IAppDbContext db)
    : IRequestHandler<ListDoctorsQuery, PagedResult<DoctorDto>>
{
    public async Task<PagedResult<DoctorDto>> Handle(ListDoctorsQuery request, CancellationToken cancellationToken)
    {
        var query = db.Doctors.AsNoTracking().Include(d => d.Department).AsQueryable();

        if (request.DepartmentId is { } departmentId)
            query = query.Where(d => d.DepartmentId == departmentId);

        if (request.IsActive is { } isActive)
            query = query.Where(d => d.IsActive == isActive);

        if (request.Search.NormalizeSearch() is { } term)
            query = query.Where(d =>
                d.FirstName.Contains(term) || d.LastName.Contains(term) ||
                d.Specialty.Contains(term) || d.LicenseNumber.Contains(term) || d.Email.Contains(term));

        query = (request.SortBy?.ToLowerInvariant(), request.SortDescending) switch
        {
            ("specialty", false) => query.OrderBy(d => d.Specialty).ThenBy(d => d.LastName),
            ("specialty", true) => query.OrderByDescending(d => d.Specialty).ThenBy(d => d.LastName),
            ("department", false) => query.OrderBy(d => d.Department.Name).ThenBy(d => d.LastName),
            ("department", true) => query.OrderByDescending(d => d.Department.Name).ThenBy(d => d.LastName),
            ("fee", false) => query.OrderBy(d => d.ConsultationFee).ThenBy(d => d.LastName),
            ("fee", true) => query.OrderByDescending(d => d.ConsultationFee).ThenBy(d => d.LastName),
            (_, true) => query.OrderByDescending(d => d.LastName).ThenByDescending(d => d.FirstName),
            _ => query.OrderBy(d => d.LastName).ThenBy(d => d.FirstName)
        };

        var page = await query.ToPagedResultAsync(request.Page, request.PageSize, cancellationToken);
        return page.Map(DoctorDto.From);
    }
}
