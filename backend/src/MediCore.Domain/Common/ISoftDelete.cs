namespace MediCore.Domain.Common;

/// <summary>
/// Entities implementing this are never physically deleted; the interceptor flips IsDeleted
/// and a global query filter hides them from normal queries.
/// </summary>
public interface ISoftDelete
{
    bool IsDeleted { get; set; }
    DateTime? DeletedAt { get; set; }
    string? DeletedBy { get; set; }
}
