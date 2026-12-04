using MediCore.Domain.Exceptions;
using MediCore.Domain.Patients;

namespace MediCore.Domain.Tests;

public class PatientTests
{
    private static readonly DateOnly Today = new(2026, 12, 1);

    private static PatientDetails Details(
        string firstName = "Sara", DateOnly? birth = null, string? bloodType = "O+", string? email = " SARA@Example.com ") =>
        new(firstName, "Adel", birth ?? new DateOnly(1990, 6, 15), Gender.Female, "01012345678",
            email, null, null, bloodType, null, null, null, null);

    [Fact]
    public void Register_NormalizesFileNumberAndEmail()
    {
        var patient = Patient.Register(" p-000007 ", Details(), Today);

        Assert.Equal("P-000007", patient.FileNumber);
        Assert.Equal("sara@example.com", patient.Email);
        Assert.Equal("Sara Adel", patient.FullName);
    }

    [Theory]
    [InlineData(1990, 12, 1, 36)]
    [InlineData(1990, 12, 2, 35)]
    [InlineData(2026, 12, 1, 0)]
    public void AgeOn_CountsFullYearsOnly(int year, int month, int day, int expectedAge)
    {
        var patient = Patient.Register("P-000001", Details(birth: new DateOnly(year, month, day)), Today);

        Assert.Equal(expectedAge, patient.AgeOn(Today));
    }

    [Fact]
    public void Register_WithBirthDateInTheFuture_Throws()
    {
        var ex = Assert.Throws<DomainException>(() =>
            Patient.Register("P-000001", Details(birth: Today.AddDays(1)), Today));

        Assert.Equal("Patient.BirthDateInFuture", ex.Code);
    }

    [Fact]
    public void Register_WithUnknownBloodType_Throws()
    {
        var ex = Assert.Throws<DomainException>(() =>
            Patient.Register("P-000001", Details(bloodType: "Z+"), Today));

        Assert.Equal("Patient.InvalidBloodType", ex.Code);
    }

    [Fact]
    public void Register_WithBlankName_Throws()
    {
        var ex = Assert.Throws<DomainException>(() =>
            Patient.Register("P-000001", Details(firstName: " "), Today));

        Assert.Equal("Patient.NameRequired", ex.Code);
    }

    [Fact]
    public void Update_CanDeactivateThePatient()
    {
        var patient = Patient.Register("P-000001", Details(), Today);

        patient.Update(Details(firstName: "Salma"), isActive: false, Today);

        Assert.False(patient.IsActive);
        Assert.Equal("Salma", patient.FirstName);
    }
}
