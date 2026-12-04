using MediCore.Domain.Departments;
using MediCore.Domain.Exceptions;

namespace MediCore.Domain.Tests;

public class DepartmentTests
{
    [Fact]
    public void Create_WithValidData_IsActiveAndNormalizesCode()
    {
        var department = Department.Create("Cardiology", " card ", 20);

        Assert.Equal("CARD", department.Code);
        Assert.Equal("Cardiology", department.Name);
        Assert.True(department.IsActive);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_WithBlankName_Throws(string name)
    {
        var ex = Assert.Throws<DomainException>(() => Department.Create(name, "CARD", 10));

        Assert.Equal("Department.NameRequired", ex.Code);
    }

    [Fact]
    public void Create_WithNegativeCapacity_Throws()
    {
        var ex = Assert.Throws<DomainException>(() => Department.Create("Cardiology", "CARD", -1));

        Assert.Equal("Department.InvalidCapacity", ex.Code);
    }

    [Fact]
    public void Deactivate_MarksDepartmentInactive()
    {
        var department = Department.Create("Cardiology", "CARD", 10);

        department.Deactivate();

        Assert.False(department.IsActive);
    }

    [Fact]
    public void AssignHead_WithEmptyId_Throws()
    {
        var department = Department.Create("Cardiology", "CARD", 10);

        Assert.Throws<DomainException>(() => department.AssignHead(Guid.Empty));
    }
}
