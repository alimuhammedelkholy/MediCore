using Asp.Versioning;
using MediatR;
using MediCore.Application.Common.Models;
using MediCore.Application.Features.Departments;
using MediCore.Domain.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCore.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
public class DepartmentsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.DepartmentsView)]
    public async Task<ActionResult<PagedResult<DepartmentDto>>> List([FromQuery] ListDepartmentsQuery query, CancellationToken ct) =>
        Ok(await sender.Send(query, ct));

    /// <summary>Active departments as id/name pairs, for dropdowns.</summary>
    [HttpGet("lookup")]
    [Authorize(Policy = Permissions.DepartmentsView)]
    public async Task<ActionResult<IReadOnlyList<DepartmentLookupDto>>> Lookup(CancellationToken ct) =>
        Ok(await sender.Send(new DepartmentLookupQuery(), ct));

    [HttpGet("{id:guid}")]
    [Authorize(Policy = Permissions.DepartmentsView)]
    public async Task<ActionResult<DepartmentDto>> Get(Guid id, CancellationToken ct) =>
        Ok(await sender.Send(new GetDepartmentQuery(id), ct));

    [HttpPost]
    [Authorize(Policy = Permissions.DepartmentsManage)]
    public async Task<ActionResult<DepartmentDto>> Create(CreateDepartmentCommand command, CancellationToken ct)
    {
        var department = await sender.Send(command, ct);
        return Created($"/api/v1/departments/{department.Id}", department);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = Permissions.DepartmentsManage)]
    public async Task<ActionResult<DepartmentDto>> Update(Guid id, UpdateDepartmentCommand command, CancellationToken ct) =>
        Ok(await sender.Send(command with { Id = id }, ct));

    /// <summary>Returns 409 while the department still has doctors.</summary>
    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Permissions.DepartmentsManage)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await sender.Send(new DeleteDepartmentCommand(id), ct);
        return NoContent();
    }
}
