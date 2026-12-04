using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Appointments;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Appointments;

public sealed record GetAppointmentQuery(Guid Id) : IRequest<AppointmentDto>;

public sealed class GetAppointmentQueryHandler(IAppDbContext db) : IRequestHandler<GetAppointmentQuery, AppointmentDto>
{
    public async Task<AppointmentDto> Handle(GetAppointmentQuery request, CancellationToken cancellationToken)
    {
        var appointment = await db.Appointments.AsNoTracking().WithPeople()
                .FirstOrDefaultAsync(a => a.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Appointment), request.Id);

        return AppointmentDto.From(appointment);
    }
}
