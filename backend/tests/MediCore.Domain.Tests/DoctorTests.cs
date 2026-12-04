using MediCore.Domain.Doctors;
using MediCore.Domain.Exceptions;

namespace MediCore.Domain.Tests;

public class DoctorTests
{
    private static Doctor Create(decimal fee = 300, string license = "eg-card-1001") =>
        Doctor.Create("Laila", "Mansour", " Laila@Medicore.local ", "01000000001", "Cardiologist",
            license, Guid.NewGuid(), fee, null);

    [Fact]
    public void Create_NormalizesLicenseAndEmail_AndBuildsFullName()
    {
        var doctor = Create();

        Assert.Equal("EG-CARD-1001", doctor.LicenseNumber);
        Assert.Equal("laila@medicore.local", doctor.Email);
        Assert.Equal("Dr. Laila Mansour", doctor.FullName);
        Assert.True(doctor.IsActive);
    }

    [Fact]
    public void Create_WithNegativeFee_Throws()
    {
        var ex = Assert.Throws<DomainException>(() => Create(fee: -1));

        Assert.Equal("Doctor.InvalidFee", ex.Code);
    }

    [Fact]
    public void Create_WithoutDepartment_Throws()
    {
        var ex = Assert.Throws<DomainException>(() =>
            Doctor.Create("Laila", "Mansour", "l@m.local", "010", "Cardiologist", "LIC-1", Guid.Empty, 100, null));

        Assert.Equal("Doctor.DepartmentRequired", ex.Code);
    }

    [Fact]
    public void Update_CanDeactivate()
    {
        var doctor = Create();

        doctor.Update("Laila", "Mansour", "l@m.local", "010", "Cardiologist", "LIC-1", Guid.NewGuid(), 500, "Bio", false);

        Assert.False(doctor.IsActive);
        Assert.Equal(500m, doctor.ConsultationFee);
    }
}
