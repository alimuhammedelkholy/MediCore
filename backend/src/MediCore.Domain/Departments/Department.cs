using MediCore.Domain.Common;
using MediCore.Domain.Exceptions;

namespace MediCore.Domain.Departments;

public sealed class Department : AuditableEntity, IAggregateRoot, ISoftDelete
{
    private Department()
    {
        // Required by EF Core.
    }

    public string Name { get; private set; } = string.Empty;
    public string Code { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public int Capacity { get; private set; }
    public bool IsActive { get; private set; } = true;

    /// <summary>Employee who heads the department. Linked to Employee in a later phase.</summary>
    public Guid? HeadEmployeeId { get; private set; }

    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public string? DeletedBy { get; set; }

    public static Department Create(string name, string code, int capacity, string? description = null)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new DomainException("Department.CodeRequired", "Department code is required.");

        var department = new Department { Code = code.Trim().ToUpperInvariant() };
        department.ApplyDetails(name, capacity, description);
        return department;
    }

    public void Update(string name, int capacity, string? description)
        => ApplyDetails(name, capacity, description);

    public void AssignHead(Guid employeeId)
    {
        if (employeeId == Guid.Empty)
            throw new DomainException("Department.InvalidHead", "A valid employee is required.");
        HeadEmployeeId = employeeId;
    }

    public void Activate() => IsActive = true;

    public void Deactivate() => IsActive = false;

    private void ApplyDetails(string name, int capacity, string? description)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Department.NameRequired", "Department name is required.");
        if (capacity < 0)
            throw new DomainException("Department.InvalidCapacity", "Capacity cannot be negative.");

        Name = name.Trim();
        Capacity = capacity;
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
    }
}
