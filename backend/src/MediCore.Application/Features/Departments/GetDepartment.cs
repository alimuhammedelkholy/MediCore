using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Departments;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Departments;

public sealed record GetDepartmentQuery(Guid Id) : IRequest<DepartmentDto>;

public sealed class GetDepartmentQueryHandler(IAppDbContext db) : IRequestHandler<GetDepartmentQuery, DepartmentDto>
{
    public async Task<DepartmentDto> Handle(GetDepartmentQuery request, CancellationToken cancellationToken)
    {
        var department = await db.Departments.AsNoTracking().FirstOrDefaultAsync(d => d.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Department), request.Id);

        var doctorCount = await db.Doctors.CountAsync(d => d.DepartmentId == department.Id, cancellationToken);
        return DepartmentDto.From(department, doctorCount);
    }
}

public sealed record DepartmentLookupQuery : IRequest<IReadOnlyList<DepartmentLookupDto>>;

public sealed class DepartmentLookupQueryHandler(IAppDbContext db)
    : IRequestHandler<DepartmentLookupQuery, IReadOnlyList<DepartmentLookupDto>>
{
    public async Task<IReadOnlyList<DepartmentLookupDto>> Handle(DepartmentLookupQuery request, CancellationToken cancellationToken) =>
        await db.Departments.AsNoTracking()
            .Where(d => d.IsActive)
            .OrderBy(d => d.Name)
            .Select(d => new DepartmentLookupDto(d.Id, d.Name))
            .ToListAsync(cancellationToken);
}
