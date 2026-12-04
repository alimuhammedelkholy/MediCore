using MediCore.Domain.Exceptions;

namespace MediCore.Domain.ValueObjects;

/// <summary>Immutable monetary amount. Always a decimal, rounded to 2 places.</summary>
public sealed record Money
{
    public const string DefaultCurrency = "EGP";

    public decimal Amount { get; }
    public string Currency { get; }

    private Money(decimal amount, string currency)
    {
        Amount = amount;
        Currency = currency;
    }

    public static Money Of(decimal amount, string currency = DefaultCurrency)
    {
        if (amount < 0)
            throw new DomainException("Money.Negative", "Amount cannot be negative.");
        if (string.IsNullOrWhiteSpace(currency))
            throw new DomainException("Money.CurrencyRequired", "Currency is required.");

        return new Money(decimal.Round(amount, 2, MidpointRounding.AwayFromZero), currency.Trim().ToUpperInvariant());
    }

    public static Money Zero(string currency = DefaultCurrency) => Of(0, currency);

    public Money Add(Money other)
    {
        EnsureSameCurrency(other);
        return Of(Amount + other.Amount, Currency);
    }

    public Money Subtract(Money other)
    {
        EnsureSameCurrency(other);
        if (other.Amount > Amount)
            throw new DomainException("Money.Insufficient", "Cannot subtract more than the available amount.");
        return Of(Amount - other.Amount, Currency);
    }

    private void EnsureSameCurrency(Money other)
    {
        if (Currency != other.Currency)
            throw new DomainException("Money.CurrencyMismatch", "Cannot combine different currencies.");
    }
}
