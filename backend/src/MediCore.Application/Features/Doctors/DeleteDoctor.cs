using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Doctors;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Doctors;

public sealed record DeleteDoctorCommand(Guid Id) : IRequest;

public sealed class DeleteDoctorCommandHandler(IAppDbContext db, IDateTimeProvider clock)
    : IRequestHandler<DeleteDoctorCommand>
{
    public async Task Handle(DeleteDoctorCommand request, CancellationToken cancellationToken)
    {
        var doctor = await db.Doctors.FirstOrDefaultAsync(d => d.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Doctor), request.Id);

        var now = clock.UtcNow;
        var hasUpcoming = await db.Appointments.AnyAsync(a =>
            a.DoctorId == doctor.Id && a.StartsAt > now &&
            (a.Status == Domain.Appointments.AppointmentStatus.Scheduled ||
             a.Status == Domain.Appointments.AppointmentStatus.Confirmed), cancellationToken);

        if (hasUpcoming)
            throw new ConflictException("This doctor still has upcoming appointments. Cancel or move them first.");

        db.Doctors.Remove(doctor);
        await db.SaveChangesAsync(cancellationToken);
    }
}
