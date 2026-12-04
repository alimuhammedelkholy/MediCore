using System.Linq.Expressions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Appointments;
using MediCore.Domain.Common;
using MediCore.Domain.Departments;
using MediCore.Domain.Doctors;
using MediCore.Domain.Identity;
using MediCore.Domain.Patients;
using MediCore.Infrastructure.Persistence.Converters;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IAppDbContext
{
    public const string PatientNumberSequence = "PatientFileNumbers";

    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<Appointment> Appointments => Set<Appointment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
        modelBuilder.HasSequence<int>(PatientNumberSequence).StartsAt(1).IncrementsBy(1);
        ApplySoftDeleteFilter(modelBuilder);
        base.OnModelCreating(modelBuilder);
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // Every decimal (money) column defaults to decimal(18,2) unless configured otherwise.
        configurationBuilder.Properties<decimal>().HavePrecision(18, 2);

        // SQL Server returns DateTime without a time zone. Marking values as UTC on the way out makes
        // the API serialize them with a trailing "Z", so browsers show the right local time.
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
    }

    /// <summary>Hides soft-deleted rows from every query on entities implementing ISoftDelete.</summary>
    private static void ApplySoftDeleteFilter(ModelBuilder modelBuilder)
    {
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (!typeof(ISoftDelete).IsAssignableFrom(entityType.ClrType))
                continue;

            var parameter = Expression.Parameter(entityType.ClrType, "e");
            var isDeleted = Expression.Property(parameter, nameof(ISoftDelete.IsDeleted));
            var filter = Expression.Lambda(Expression.Equal(isDeleted, Expression.Constant(false)), parameter);

            entityType.SetQueryFilter(filter);
        }
    }
}
