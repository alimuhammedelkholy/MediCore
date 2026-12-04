using MediCore.Domain.Doctors;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace MediCore.Infrastructure.Persistence.Configurations;

public sealed class DoctorConfiguration : IEntityTypeConfiguration<Doctor>
{
    public void Configure(EntityTypeBuilder<Doctor> builder)
    {
        builder.ToTable("Doctors", t => t.HasCheckConstraint("CK_Doctors_Fee", "[ConsultationFee] >= 0"));
        builder.HasKey(d => d.Id);

        builder.Property(d => d.FirstName).IsRequired().HasMaxLength(60);
        builder.Property(d => d.LastName).IsRequired().HasMaxLength(60);
        builder.Property(d => d.Email).IsRequired().HasMaxLength(256);
        builder.Property(d => d.Phone).IsRequired().HasMaxLength(30);
        builder.Property(d => d.Specialty).IsRequired().HasMaxLength(100);
        builder.Property(d => d.LicenseNumber).IsRequired().HasMaxLength(50);
        builder.Property(d => d.Bio).HasMaxLength(1000);
        builder.Property(d => d.CreatedBy).HasMaxLength(256);
        builder.Property(d => d.UpdatedBy).HasMaxLength(256);
        builder.Property(d => d.DeletedBy).HasMaxLength(256);

        builder.HasOne(d => d.Department)
            .WithMany()
            .HasForeignKey(d => d.DepartmentId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(d => d.LicenseNumber).IsUnique().HasFilter("[IsDeleted] = 0");
        builder.HasIndex(d => d.Email).IsUnique().HasFilter("[IsDeleted] = 0");
        builder.HasIndex(d => d.DepartmentId);
        builder.HasIndex(d => new { d.LastName, d.FirstName });
    }
}
