using Asp.Versioning;
using MediatR;
using MediCore.Application.Common.Models;
using MediCore.Application.Features.Appointments;
using MediCore.Domain.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCore.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
public class AppointmentsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.AppointmentsView)]
    public async Task<ActionResult<PagedResult<AppointmentDto>>> List([FromQuery] ListAppointmentsQuery query, CancellationToken ct) =>
        Ok(await sender.Send(query, ct));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.AppointmentsView)]
    public async Task<ActionResult<AppointmentDto>> Get(Guid id, CancellationToken ct) =>
        Ok(await sender.Send(new GetAppointmentQuery(id), ct));

    /// <summary>Books a visit. Returns 422 when the time is in the past or the doctor is already busy.</summary>
    [HttpPost]
    [Authorize(Policy = Permissions.AppointmentsManage)]
    public async Task<ActionResult<AppointmentDto>> Create(CreateAppointmentCommand command, CancellationToken ct)
    {
        var appointment = await sender.Send(command, ct);
        return Created($"/api/v1/appointments/{appointment.Id}", appointment);
    }

    /// <summary>Changes a booking. Only allowed while it is Scheduled or Confirmed.</summary>
    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.AppointmentsManage)]
    public async Task<ActionResult<AppointmentDto>> Update(Guid id, UpdateAppointmentCommand command, CancellationToken ct) =>
        Ok(await sender.Send(command with { Id = id }, ct));

    [HttpPost("{id:guid}/confirm")]
    [Authorize(Policy = Permissions.AppointmentsManage)]
    public async Task<ActionResult<AppointmentDto>> Confirm(Guid id, CancellationToken ct) =>
        Ok(await sender.Send(new ChangeAppointmentStatusCommand(id, AppointmentAction.Confirm), ct));

    [HttpPost("{id:guid}/complete")]
    [Authorize(Policy = Permissions.AppointmentsManage)]
    public async Task<ActionResult<AppointmentDto>> Complete(Guid id, CancellationToken ct) =>
        Ok(await sender.Send(new ChangeAppointmentStatusCommand(id, AppointmentAction.Complete), ct));

    [HttpPost("{id:guid}/no-show")]
    [Authorize(Policy = Permissions.AppointmentsManage)]
    public async Task<ActionResult<AppointmentDto>> NoShow(Guid id, CancellationToken ct) =>
        Ok(await sender.Send(new ChangeAppointmentStatusCommand(id, AppointmentAction.NoShow), ct));

    [HttpPost("{id:guid}/cancel")]
    [Authorize(Policy = Permissions.AppointmentsManage)]
    public async Task<ActionResult<AppointmentDto>> Cancel(Guid id, CancelAppointmentCommand command, CancellationToken ct) =>
        Ok(await sender.Send(command with { Id = id }, ct));
}
