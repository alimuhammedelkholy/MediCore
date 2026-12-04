using Asp.Versioning;
using MediatR;
using MediCore.Application.Common.Models;
using MediCore.Application.Features.Patients;
using MediCore.Domain.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCore.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
public class PatientsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.PatientsView)]
    public async Task<ActionResult<PagedResult<PatientDto>>> List([FromQuery] ListPatientsQuery query, CancellationToken ct) =>
        Ok(await sender.Send(query, ct));

    /// <summary>Quick search for pickers: up to 20 active patients matching name, file number or phone.</summary>
    [HttpGet("lookup")]
    [Authorize(Policy = Permissions.PatientsView)]
    public async Task<ActionResult<IReadOnlyList<PatientLookupDto>>> Lookup([FromQuery] string? search, CancellationToken ct) =>
        Ok(await sender.Send(new PatientLookupQuery(search), ct));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.PatientsView)]
    public async Task<ActionResult<PatientDto>> Get(Guid id, CancellationToken ct) =>
        Ok(await sender.Send(new GetPatientQuery(id), ct));

    [HttpPost]
    [Authorize(Policy = Permissions.PatientsManage)]
    public async Task<ActionResult<PatientDto>> Create(CreatePatientCommand command, CancellationToken ct)
    {
        var patient = await sender.Send(command, ct);
        return Created($"/api/v1/patients/{patient.Id}", patient);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.PatientsManage)]
    public async Task<ActionResult<PatientDto>> Update(Guid id, UpdatePatientCommand command, CancellationToken ct) =>
        Ok(await sender.Send(command with { Id = id }, ct));

    /// <summary>Returns 409 while the patient still has upcoming appointments.</summary>
    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.PatientsManage)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await sender.Send(new DeletePatientCommand(id), ct);
        return NoContent();
    }
}
