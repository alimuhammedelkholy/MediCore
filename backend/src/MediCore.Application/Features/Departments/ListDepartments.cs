using MediatR;
using MediCore.Application.Common.Extensions;
using MediCore.Application.Common.Interfaces;
using MediCore.Application.Common.Models;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Departments;

public sealed record ListDepartmentsQuery : PagedQuery, IRequest<PagedResult<DepartmentDto>>
{
    public bool? IsActive { get; init; }
}

public sealed class ListDepartmentsQueryHandler(IAppDbContext db)
    : IRequestHandler<ListDepartmentsQuery, PagedResult<DepartmentDto>>
{
    public async Task<PagedResult<DepartmentDto>> Handle(ListDepartmentsQuery request, CancellationToken cancellationToken)
    {
        var query = db.Departments.AsNoTracking();

        if (request.IsActive is { } isActive)
            query = query.Where(d => d.IsActive == isActive);

        if (request.Search.NormalizeSearch() is { } term)
            query = query.Where(d => d.Name.Contains(term) || d.Code.Contains(term));

        query = (request.SortBy?.ToLowerInvariant(), request.SortDescending) switch
        {
            ("code", false) => query.OrderBy(d => d.Code),
            ("code", true) => query.OrderByDescending(d => d.Code),
            ("capacity", false) => query.OrderBy(d => d.Capacity).ThenBy(d => d.Name),
            ("capacity", true) => query.OrderByDescending(d => d.Capacity).ThenBy(d => d.Name),
            (_, true) => query.OrderByDescending(d => d.Name),
            _ => query.OrderBy(d => d.Name)
        };

        var page = await query.ToPagedResultAsync(request.Page, request.PageSize, cancellationToken);

        var ids = page.Items.Select(d => d.Id).ToList();
        var doctorCounts = await db.Doctors
            .Where(d => ids.Contains(d.DepartmentId))
            .GroupBy(d => d.DepartmentId)
            .Select(g => new { DepartmentId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.DepartmentId, x => x.Count, cancellationToken);

        return page.Map(d => DepartmentDto.From(d, doctorCounts.GetValueOrDefault(d.Id)));
    }
}
