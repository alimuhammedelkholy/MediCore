using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Appointments;
using MediCore.Domain.Patients;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Patients;

public sealed record DeletePatientCommand(Guid Id) : IRequest;

public sealed class DeletePatientCommandHandler(IAppDbContext db, IDateTimeProvider clock)
    : IRequestHandler<DeletePatientCommand>
{
    public async Task Handle(DeletePatientCommand request, CancellationToken cancellationToken)
    {
        var patient = await db.Patients.FirstOrDefaultAsync(p => p.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Patient), request.Id);

        var now = clock.UtcNow;
        var hasUpcoming = await db.Appointments.AnyAsync(a =>
            a.PatientId == patient.Id && a.StartsAt > now &&
            (a.Status == AppointmentStatus.Scheduled || a.Status == AppointmentStatus.Confirmed), cancellationToken);

        if (hasUpcoming)
            throw new ConflictException("This patient still has upcoming appointments. Cancel them first.");

        db.Patients.Remove(patient);
        await db.SaveChangesAsync(cancellationToken);
    }
}
