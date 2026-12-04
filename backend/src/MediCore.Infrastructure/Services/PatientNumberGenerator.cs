using System.Data;
using MediCore.Application.Common.Interfaces;
using MediCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace MediCore.Infrastructure.Services;

/// <summary>Hands out file numbers from a SQL Server sequence, so two receptionists never get the same one.</summary>
public sealed class PatientNumberGenerator(AppDbContext db) : IPatientNumberGenerator
{
    public async Task<string> NextAsync(CancellationToken cancellationToken)
    {
        var connection = db.Database.GetDbConnection();
        var wasClosed = connection.State != ConnectionState.Open;
        if (wasClosed)
            await connection.OpenAsync(cancellationToken);

        try
        {
            await using var command = connection.CreateCommand();
            command.CommandText = $"SELECT NEXT VALUE FOR [{AppDbContext.PatientNumberSequence}]";

            // Reuse the context's transaction if there is one, otherwise the command would be rejected.
            command.Transaction = db.Database.CurrentTransaction?.GetDbTransaction();

            var next = Convert.ToInt32(await command.ExecuteScalarAsync(cancellationToken));
            return $"P-{next:D6}";
        }
        finally
        {
            if (wasClosed)
                await connection.CloseAsync();
        }
    }
}
