using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Extensions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Patients;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Patients;

public sealed record GetPatientQuery(Guid Id) : IRequest<PatientDto>;

public sealed class GetPatientQueryHandler(IAppDbContext db, IDateTimeProvider clock)
    : IRequestHandler<GetPatientQuery, PatientDto>
{
    public async Task<PatientDto> Handle(GetPatientQuery request, CancellationToken cancellationToken)
    {
        var patient = await db.Patients.AsNoTracking().FirstOrDefaultAsync(p => p.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Patient), request.Id);

        return PatientDto.From(patient, DateOnly.FromDateTime(clock.UtcNow));
    }
}

public sealed record PatientLookupQuery(string? Search) : IRequest<IReadOnlyList<PatientLookupDto>>;

public sealed class PatientLookupQueryHandler(IAppDbContext db)
    : IRequestHandler<PatientLookupQuery, IReadOnlyList<PatientLookupDto>>
{
    private const int MaxResults = 20;

    public async Task<IReadOnlyList<PatientLookupDto>> Handle(PatientLookupQuery request, CancellationToken cancellationToken)
    {
        var query = db.Patients.AsNoTracking().Where(p => p.IsActive);

        if (request.Search.NormalizeSearch() is { } term)
            query = query.Where(p =>
                p.FirstName.Contains(term) || p.LastName.Contains(term) ||
                p.FileNumber.Contains(term) || p.Phone.Contains(term));

        var patients = await query
            .OrderBy(p => p.LastName).ThenBy(p => p.FirstName)
            .Take(MaxResults)
            .ToListAsync(cancellationToken);

        return patients.Select(p => new PatientLookupDto(p.Id, p.FileNumber, p.FullName)).ToList();
    }
}
