using Asp.Versioning;
using MediatR;
using MediCore.Application.Features.Dashboard;
using MediCore.Domain.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediCore.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
public class DashboardController(ISender sender) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = Permissions.DashboardView)]
    public async Task<ActionResult<DashboardDto>> Get(CancellationToken ct) =>
        Ok(await sender.Send(new GetDashboardQuery(), ct));
}
