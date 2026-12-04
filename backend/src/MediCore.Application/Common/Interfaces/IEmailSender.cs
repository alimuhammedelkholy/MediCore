namespace MediCore.Application.Common.Interfaces;

/// <summary>
/// Sends e-mail to users. The development implementation only writes the message to the log;
/// plug in SMTP or a mail service for production.
/// </summary>
public interface IEmailSender
{
    Task SendAsync(string toEmail, string subject, string body, CancellationToken cancellationToken);
}
