using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace MediCore.Infrastructure.Persistence.Interceptors;

/// <summary>
/// Stamps audit fields (UTC) and converts physical deletes into soft deletes
/// for every entity saved through the DbContext.
/// </summary>
public sealed class AuditableEntitySaveChangesInterceptor(ICurrentUser currentUser, IDateTimeProvider clock)
    : SaveChangesInterceptor
{
    public override InterceptionResult<int> SavingChanges(
        DbContextEventData eventData,
        InterceptionResult<int> result)
    {
        ApplyAuditRules(eventData.Context);
        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        ApplyAuditRules(eventData.Context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    private void ApplyAuditRules(DbContext? context)
    {
        if (context is null)
            return;

        var now = clock.UtcNow;
        var user = currentUser.UserName ?? "system";

        foreach (var entry in context.ChangeTracker.Entries().ToList())
        {
            if (entry is { Entity: ISoftDelete softDelete, State: EntityState.Deleted })
            {
                entry.State = EntityState.Modified;
                softDelete.IsDeleted = true;
                softDelete.DeletedAt = now;
                softDelete.DeletedBy = user;
            }

            if (entry.Entity is not AuditableEntity auditable)
                continue;

            if (entry.State == EntityState.Added)
            {
                auditable.CreatedAt = now;
                auditable.CreatedBy = user;
            }
            else if (entry.State == EntityState.Modified)
            {
                auditable.UpdatedAt = now;
                auditable.UpdatedBy = user;
            }
        }
    }
}
