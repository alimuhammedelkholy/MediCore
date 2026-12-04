using MediCore.Domain.Departments;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace MediCore.Infrastructure.Persistence.Configurations;

public sealed class DepartmentConfiguration : IEntityTypeConfiguration<Department>
{
    public void Configure(EntityTypeBuilder<Department> builder)
    {
        builder.ToTable("Departments", t => t.HasCheckConstraint("CK_Departments_Capacity", "[Capacity] >= 0"));

        builder.HasKey(d => d.Id);

        builder.Property(d => d.Name).IsRequired().HasMaxLength(100);
        builder.Property(d => d.Code).IsRequired().HasMaxLength(20);
        builder.Property(d => d.Description).HasMaxLength(500);
        builder.Property(d => d.CreatedBy).HasMaxLength(256);
        builder.Property(d => d.UpdatedBy).HasMaxLength(256);
        builder.Property(d => d.DeletedBy).HasMaxLength(256);

        // The code must be unique among departments that have not been soft-deleted.
        builder.HasIndex(d => d.Code).IsUnique().HasFilter("[IsDeleted] = 0");
        builder.HasIndex(d => d.Name);
    }
}
