using MediCore.Domain.Appointments;
using MediCore.Domain.Departments;
using MediCore.Domain.Doctors;
using MediCore.Domain.Identity;
using MediCore.Domain.Patients;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace MediCore.Application.Common.Interfaces;

/// <summary>
/// The Application layer talks to the database through this abstraction.
/// EF Core's DbSet already acts as a repository, so no generic repository is added on top.
/// </summary>
public interface IAppDbContext
{
    DbSet<User> Users { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<Department> Departments { get; }
    DbSet<Doctor> Doctors { get; }
    DbSet<Patient> Patients { get; }
    DbSet<Appointment> Appointments { get; }

    /// <summary>Exposed so handlers can start explicit transactions when a use case needs one.</summary>
    DatabaseFacade Database { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
