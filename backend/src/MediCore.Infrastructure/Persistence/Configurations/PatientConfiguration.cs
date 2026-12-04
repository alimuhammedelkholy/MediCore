using MediCore.Domain.Patients;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace MediCore.Infrastructure.Persistence.Configurations;

public sealed class PatientConfiguration : IEntityTypeConfiguration<Patient>
{
    public void Configure(EntityTypeBuilder<Patient> builder)
    {
        builder.ToTable("Patients");
        builder.HasKey(p => p.Id);

        builder.Property(p => p.FileNumber).IsRequired().HasMaxLength(20);
        builder.Property(p => p.FirstName).IsRequired().HasMaxLength(60);
        builder.Property(p => p.LastName).IsRequired().HasMaxLength(60);
        builder.Property(p => p.DateOfBirth).HasColumnType("date");
        builder.Property(p => p.Gender).HasConversion<string>().HasMaxLength(10);
        builder.Property(p => p.Phone).IsRequired().HasMaxLength(30);
        builder.Property(p => p.Email).HasMaxLength(256);
        builder.Property(p => p.Address).HasMaxLength(300);
        builder.Property(p => p.NationalId).HasMaxLength(30);
        builder.Property(p => p.BloodType).HasMaxLength(3);
        builder.Property(p => p.EmergencyContactName).HasMaxLength(120);
        builder.Property(p => p.EmergencyContactPhone).HasMaxLength(30);
        builder.Property(p => p.Allergies).HasMaxLength(500);
        builder.Property(p => p.Notes).HasMaxLength(2000);
        builder.Property(p => p.CreatedBy).HasMaxLength(256);
        builder.Property(p => p.UpdatedBy).HasMaxLength(256);
        builder.Property(p => p.DeletedBy).HasMaxLength(256);

        builder.HasIndex(p => p.FileNumber).IsUnique();
        builder.HasIndex(p => p.NationalId).IsUnique().HasFilter("[IsDeleted] = 0 AND [NationalId] IS NOT NULL");
        builder.HasIndex(p => new { p.LastName, p.FirstName });
        builder.HasIndex(p => p.Phone);
    }
}
