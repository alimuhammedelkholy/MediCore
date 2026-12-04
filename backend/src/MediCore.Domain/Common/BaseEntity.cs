namespace MediCore.Domain.Common;

public abstract class BaseEntity
{
    // Version 7 GUIDs are time-ordered, which keeps clustered index inserts efficient.
    public Guid Id { get; protected set; } = Guid.CreateVersion7();
}
