using Asp.Versioning;
using MediatR;
using MediCore.Application.Common.Models;
using MediCore.Application.Features.Doctors;
using MediCore.Domain.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCore.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
public class DoctorsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.DoctorsView)]
    public async Task<ActionResult<PagedResult<DoctorDto>>> List([FromQuery] ListDoctorsQuery query, CancellationToken ct) =>
        Ok(await sender.Send(query, ct));

    /// <summary>Active doctors as id/name/specialty, optionally limited to one department.</summary>
    [HttpGet("lookup")]
    [Authorize(Policy = Permissions.DoctorsView)]
    public async Task<ActionResult<IReadOnlyList<DoctorLookupDto>>> Lookup([FromQuery] Guid? departmentId, CancellationToken ct) =>
        Ok(await sender.Send(new DoctorLookupQuery(departmentId), ct));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.DoctorsView)]
    public async Task<ActionResult<DoctorDto>> Get(Guid id, CancellationToken ct) =>
        Ok(await sender.Send(new GetDoctorQuery(id), ct));

    [HttpPost]
    [Authorize(Policy = Permissions.DoctorsManage)]
    public async Task<ActionResult<DoctorDto>> Create(CreateDoctorCommand command, CancellationToken ct)
    {
        var doctor = await sender.Send(command, ct);
        return Created($"/api/v1/doctors/{doctor.Id}", doctor);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.DoctorsManage)]
    public async Task<ActionResult<DoctorDto>> Update(Guid id, UpdateDoctorCommand command, CancellationToken ct) =>
        Ok(await sender.Send(command with { Id = id }, ct));

    /// <summary>Returns 409 while the doctor still has upcoming appointments.</summary>
    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.DoctorsManage)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await sender.Send(new DeleteDoctorCommand(id), ct);
        return NoContent();
    }
}
