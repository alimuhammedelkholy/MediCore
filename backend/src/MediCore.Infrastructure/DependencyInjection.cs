using MediCore.Application.Common;
using MediCore.Application.Common.Interfaces;
using MediCore.Infrastructure.Persistence;
using MediCore.Infrastructure.Persistence.Interceptors;
using MediCore.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace MediCore.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Connection string 'DefaultConnection' is not configured.");

        services.AddSingleton<IDateTimeProvider, SystemDateTimeProvider>();
        services.AddScoped<AuditableEntitySaveChangesInterceptor>();

        services.AddDbContext<AppDbContext>((serviceProvider, options) =>
            options
                .UseSqlServer(connectionString, sql =>
                    sql.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName))
                .AddInterceptors(serviceProvider.GetRequiredService<AuditableEntitySaveChangesInterceptor>()));

        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        services.AddSingleton(JwtOptions.FromConfiguration(configuration));
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<ITokenService, TokenService>();
        services.AddScoped<IPatientNumberGenerator, PatientNumberGenerator>();

        services.AddSingleton<IEmailSender, LoggingEmailSender>();
        services.AddSingleton(new AuthSettings(
            !bool.TryParse(configuration["Auth:AllowSelfRegistration"], out var allowSignUp) || allowSignUp,
            bool.TryParse(configuration["Auth:ExposeResetToken"], out var exposeToken) && exposeToken,
            configuration["Auth:FrontendBaseUrl"] ?? AuthSettings.Default.FrontendBaseUrl));

        return services;
    }
}
