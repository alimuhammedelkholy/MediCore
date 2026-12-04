using Asp.Versioning;
using MediCore.Application.Common.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace MediCore.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
public class HealthController(IDateTimeProvider clock) : ControllerBase
{
    /// <summary>Simple liveness check. Anonymous, so monitors and the login page can call it.</summary>
    [HttpGet]
    public IActionResult Get() => Ok(new { status = "Healthy", utcTime = clock.UtcNow });
}
