using System.Reflection;
using MediCore.Domain.Departments;
using NetArchTest.Rules;

namespace MediCore.Architecture.Tests;

/// <summary>Fails the build if a layer references something it must not (Clean Architecture rules).</summary>
public class LayerDependencyTests
{
    private static readonly Assembly Domain = typeof(Department).Assembly;
    private static readonly Assembly Application = typeof(MediCore.Application.DependencyInjection).Assembly;
    private static readonly Assembly Infrastructure = typeof(MediCore.Infrastructure.DependencyInjection).Assembly;

    [Fact]
    public void Domain_DoesNotDependOnOtherLayers()
    {
        var result = Types.InAssembly(Domain)
            .ShouldNot()
            .HaveDependencyOnAny("MediCore.Application", "MediCore.Infrastructure", "MediCore.API")
            .GetResult();

        Assert.True(result.IsSuccessful, Describe(result));
    }

    [Fact]
    public void Application_DoesNotDependOnInfrastructureOrApi()
    {
        var result = Types.InAssembly(Application)
            .ShouldNot()
            .HaveDependencyOnAny("MediCore.Infrastructure", "MediCore.API")
            .GetResult();

        Assert.True(result.IsSuccessful, Describe(result));
    }

    [Fact]
    public void Infrastructure_DoesNotDependOnApi()
    {
        var result = Types.InAssembly(Infrastructure)
            .ShouldNot()
            .HaveDependencyOn("MediCore.API")
            .GetResult();

        Assert.True(result.IsSuccessful, Describe(result));
    }

    private static string Describe(TestResult result) =>
        result.FailingTypeNames is null ? string.Empty : "Violations: " + string.Join(", ", result.FailingTypeNames);
}
