using MediCore.Application.Common.Interfaces;
using MediCore.Infrastructure.Persistence.Seed;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace MediCore.Infrastructure.Persistence;

/// <summary>Brings the development database up to date and fills it with demo data on first start.</summary>
public static class DatabaseInitializer
{
    public static async Task InitializeAsync(IServiceProvider services, CancellationToken cancellationToken = default)
    {
        await using var scope = services.CreateAsyncScope();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(DatabaseInitializer));
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        if (db.Database.GetMigrations().Any())
        {
            await db.Database.MigrateAsync(cancellationToken);
        }
        else
        {
            // Fresh clone without a migration yet: build the schema straight from the model.
            // See the README ("Database") for how to add real migrations.
            logger.LogWarning("No EF Core migration found; creating the schema directly from the model.");

            // A database left over from an older version of the project has some tables but not ours,
            // and EnsureCreated would skip it. This initializer only runs in Development, where the
            // database holds demo data, so it is safe to start over.
            if (await db.Database.CanConnectAsync(cancellationToken) && !await HasCurrentSchemaAsync(db, cancellationToken))
            {
                logger.LogWarning("The development database has an outdated schema; recreating it.");
                await db.Database.EnsureDeletedAsync(cancellationToken);
            }

            await db.Database.EnsureCreatedAsync(cancellationToken);
        }

        await DemoDataSeeder.SeedAsync(
            db,
            scope.ServiceProvider.GetRequiredService<IPasswordHasher>(),
            scope.ServiceProvider.GetRequiredService<IPatientNumberGenerator>(),
            scope.ServiceProvider.GetRequiredService<IDateTimeProvider>(),
            logger,
            cancellationToken);
    }

    private static async Task<bool> HasCurrentSchemaAsync(AppDbContext db, CancellationToken cancellationToken)
    {
        try
        {
            // Touches every table the app needs; a missing one throws "Invalid object name".
            await db.Users.IgnoreQueryFilters().AnyAsync(cancellationToken);
            await db.Departments.IgnoreQueryFilters().AnyAsync(cancellationToken);
            await db.Doctors.IgnoreQueryFilters().AnyAsync(cancellationToken);
            await db.Patients.IgnoreQueryFilters().AnyAsync(cancellationToken);
            await db.Appointments.AnyAsync(cancellationToken);
            await db.RefreshTokens.AnyAsync(cancellationToken);
            return true;
        }
        catch (Microsoft.Data.SqlClient.SqlException)
        {
            return false;
        }
    }
}
