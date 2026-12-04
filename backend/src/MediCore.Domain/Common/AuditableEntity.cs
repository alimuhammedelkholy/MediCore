namespace MediCore.Domain.Common;

/// <summary>
/// Audit fields are filled automatically by the EF Core SaveChanges interceptor.
/// All timestamps are UTC.
/// </summary>
public abstract class AuditableEntity : BaseEntity
{
    public DateTime CreatedAt { get; set; }
    public string? CreatedBy { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public string? UpdatedBy { get; set; }
}
