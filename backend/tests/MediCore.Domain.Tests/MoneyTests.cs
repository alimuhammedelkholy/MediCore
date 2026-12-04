using MediCore.Domain.Exceptions;
using MediCore.Domain.ValueObjects;

namespace MediCore.Domain.Tests;

public class MoneyTests
{
    [Fact]
    public void Of_RoundsToTwoDecimalPlaces()
    {
        var money = Money.Of(10.005m);

        Assert.Equal(10.01m, money.Amount);
    }

    [Fact]
    public void Of_NegativeAmount_Throws()
    {
        var ex = Assert.Throws<DomainException>(() => Money.Of(-1m));

        Assert.Equal("Money.Negative", ex.Code);
    }

    [Fact]
    public void Add_DifferentCurrencies_Throws()
    {
        var egp = Money.Of(10m, "EGP");
        var usd = Money.Of(10m, "USD");

        var ex = Assert.Throws<DomainException>(() => egp.Add(usd));

        Assert.Equal("Money.CurrencyMismatch", ex.Code);
    }

    [Fact]
    public void Subtract_MoreThanAvailable_Throws()
    {
        var ex = Assert.Throws<DomainException>(() => Money.Of(5m).Subtract(Money.Of(6m)));

        Assert.Equal("Money.Insufficient", ex.Code);
    }

    [Fact]
    public void Add_SameCurrency_SumsAmounts()
    {
        var total = Money.Of(100.50m).Add(Money.Of(49.50m));

        Assert.Equal(150m, total.Amount);
    }
}
