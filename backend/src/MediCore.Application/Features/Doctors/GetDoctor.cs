using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Doctors;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Doctors;

public sealed record GetDoctorQuery(Guid Id) : IRequest<DoctorDto>;

public sealed class GetDoctorQueryHandler(IAppDbContext db) : IRequestHandler<GetDoctorQuery, DoctorDto>
{
    public async Task<DoctorDto> Handle(GetDoctorQuery request, CancellationToken cancellationToken)
    {
        var doctor = await db.Doctors.AsNoTracking().Include(d => d.Department)
                .FirstOrDefaultAsync(d => d.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Doctor), request.Id);

        return DoctorDto.From(doctor);
    }
}

public sealed record DoctorLookupQuery(Guid? DepartmentId) : IRequest<IReadOnlyList<DoctorLookupDto>>;

public sealed class DoctorLookupQueryHandler(IAppDbContext db)
    : IRequestHandler<DoctorLookupQuery, IReadOnlyList<DoctorLookupDto>>
{
    public async Task<IReadOnlyList<DoctorLookupDto>> Handle(DoctorLookupQuery request, CancellationToken cancellationToken)
    {
        var query = db.Doctors.AsNoTracking().Where(d => d.IsActive);

        if (request.DepartmentId is { } departmentId)
            query = query.Where(d => d.DepartmentId == departmentId);

        var doctors = await query.OrderBy(d => d.LastName).ThenBy(d => d.FirstName).ToListAsync(cancellationToken);
        return doctors.Select(d => new DoctorLookupDto(d.Id, d.FullName, d.Specialty)).ToList();
    }
}
