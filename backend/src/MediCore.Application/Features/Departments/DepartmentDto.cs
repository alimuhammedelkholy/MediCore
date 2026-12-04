using MediCore.Domain.Departments;

namespace MediCore.Application.Features.Departments;

public sealed record DepartmentDto(
    Guid Id,
    string Name,
    string Code,
    string? Description,
    int Capacity,
    bool IsActive,
    int DoctorCount,
    DateTime CreatedAt)
{
    public static DepartmentDto From(Department department, int doctorCount) => new(
        department.Id, department.Name, department.Code, department.Description,
        department.Capacity, department.IsActive, doctorCount, department.CreatedAt);
}

public sealed record DepartmentLookupDto(Guid Id, string Name);
