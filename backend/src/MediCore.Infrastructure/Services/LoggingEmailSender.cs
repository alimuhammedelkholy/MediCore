using MediCore.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;

namespace MediCore.Infrastructure.Services;

/// <summary>
/// Development stand-in for a real mail service: the message (including any reset link)
/// is written to the API console instead of being sent.
/// </summary>
public sealed class LoggingEmailSender(ILogger<LoggingEmailSender> logger) : IEmailSender
{
    public Task SendAsync(string toEmail, string subject, string body, CancellationToken cancellationToken)
    {
        logger.LogInformation("E-mail to {To} | {Subject}\n{Body}", toEmail, subject, body);
        return Task.CompletedTask;
    }
}
