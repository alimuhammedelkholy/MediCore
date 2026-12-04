using System.Text.Json.Serialization;
using FluentValidation;
using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Appointments;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Appointments;

public enum AppointmentAction
{
    Confirm,
    Complete,
    NoShow
}

public sealed record ChangeAppointmentStatusCommand(Guid Id, AppointmentAction Action) : IRequest<AppointmentDto>;

public sealed record CancelAppointmentCommand : IRequest<AppointmentDto>
{
    /// <summary>Comes from the URL, never from the request body.</summary>
    [JsonIgnore]
    public Guid Id { get; init; }

    public string Reason { get; init; } = string.Empty;
}

public sealed class CancelAppointmentCommandValidator : AbstractValidator<CancelAppointmentCommand>
{
    public CancelAppointmentCommandValidator() => RuleFor(x => x.Reason).NotEmpty().MaximumLength(300);
}

public sealed class ChangeAppointmentStatusCommandHandler(IAppDbContext db)
    : IRequestHandler<ChangeAppointmentStatusCommand, AppointmentDto>
{
    public async Task<AppointmentDto> Handle(ChangeAppointmentStatusCommand request, CancellationToken cancellationToken)
    {
        var appointment = await db.Appointments.FirstOrDefaultAsync(a => a.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Appointment), request.Id);

        switch (request.Action)
        {
            case AppointmentAction.Confirm:
                appointment.Confirm();
                break;
            case AppointmentAction.Complete:
                appointment.Complete();
                break;
            case AppointmentAction.NoShow:
                appointment.MarkNoShow();
                break;
        }

        await db.SaveChangesAsync(cancellationToken);
        return await AppointmentLoader.LoadAsync(db, appointment.Id, cancellationToken);
    }
}

public sealed class CancelAppointmentCommandHandler(IAppDbContext db)
    : IRequestHandler<CancelAppointmentCommand, AppointmentDto>
{
    public async Task<AppointmentDto> Handle(CancelAppointmentCommand request, CancellationToken cancellationToken)
    {
        var appointment = await db.Appointments.FirstOrDefaultAsync(a => a.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Appointment), request.Id);

        appointment.Cancel(request.Reason);
        await db.SaveChangesAsync(cancellationToken);

        return await AppointmentLoader.LoadAsync(db, appointment.Id, cancellationToken);
    }
}
