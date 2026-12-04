using System.Text.Json;
using FluentValidation;
using MediCore.Application.Common.Exceptions;
using MediCore.Domain.Exceptions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MediCore.API.Middleware;

/// <summary>
/// Converts exceptions into RFC 7807 problem responses. Stack traces and internal messages
/// are only returned in Development.
/// </summary>
public sealed class ExceptionHandlingMiddleware(
    RequestDelegate next,
    ILogger<ExceptionHandlingMiddleware> logger,
    IHostEnvironment environment)
{
    private const int StatusLocked = 423;

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // The client disconnected; there is nobody to respond to.
            context.Response.StatusCode = 499;
        }
        catch (Exception ex)
        {
            await WriteProblemAsync(context, ex);
        }
    }

    private async Task WriteProblemAsync(HttpContext context, Exception exception)
    {
        if (context.Response.HasStarted)
        {
            logger.LogError(exception, "Exception after the response had started.");
            return;
        }

        var problem = CreateProblem(exception);
        problem.Instance = context.Request.Path;
        problem.Extensions["traceId"] = context.TraceIdentifier;

        if (problem.Status >= 500)
            logger.LogError(exception, "Unhandled exception. TraceId {TraceId}", context.TraceIdentifier);
        else
            logger.LogWarning("Request failed with {Status}: {Title}. TraceId {TraceId}",
                problem.Status, problem.Title, context.TraceIdentifier);

        context.Response.StatusCode = problem.Status ?? StatusCodes.Status500InternalServerError;
        await context.Response.WriteAsJsonAsync(
            problem, problem.GetType(), (JsonSerializerOptions?)null, "application/problem+json");
    }

    private ProblemDetails CreateProblem(Exception exception)
    {
        switch (exception)
        {
            case ValidationException validation:
                // Field names go out in camelCase, matching the JSON the client sent.
                var errors = validation.Errors
                    .GroupBy(e => ToCamelCase(e.PropertyName))
                    .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).Distinct().ToArray());
                return new ValidationProblemDetails(errors)
                {
                    Status = StatusCodes.Status400BadRequest,
                    Title = "One or more validation errors occurred."
                };

            case UnauthorizedException:
                return Create(StatusCodes.Status401Unauthorized, "Authentication failed.", exception.Message);

            case AccountLockedException:
                return Create(StatusLocked, "Account locked.", exception.Message);

            case NotFoundException:
                return Create(StatusCodes.Status404NotFound, "Resource not found.", exception.Message);

            case ForbiddenException:
                return Create(StatusCodes.Status403Forbidden, "Access denied.", exception.Message);

            case ConflictException:
                return Create(StatusCodes.Status409Conflict, "Conflict.", exception.Message);

            case DbUpdateConcurrencyException:
                return Create(StatusCodes.Status409Conflict, "Concurrency conflict.",
                    "The record was changed by someone else. Reload it and try again.");

            case DbUpdateException:
                // Unique indexes are the last line of defence against two people saving the same thing at once.
                return Create(StatusCodes.Status409Conflict, "Conflict.",
                    "This change conflicts with existing data. Check for duplicates and try again.");

            case DomainException domain:
                var problem = Create(StatusCodes.Status422UnprocessableEntity, "Business rule violated.", domain.Message);
                problem.Extensions["code"] = domain.Code;
                return problem;

            case Microsoft.Data.SqlClient.SqlException:
                // A query failed because the database is down or unreachable (constraint errors are handled above).
                return Create(
                    StatusCodes.Status503ServiceUnavailable,
                    "Database unavailable.",
                    environment.IsDevelopment()
                        ? exception.Message
                        : "The database could not be reached. Please try again in a moment.");

            case BadHttpRequestException:
                return Create(StatusCodes.Status400BadRequest, "The request could not be read.", exception.Message);

            default:
                return Create(
                    StatusCodes.Status500InternalServerError,
                    "An unexpected error occurred.",
                    environment.IsDevelopment() ? exception.ToString() : null);
        }
    }

    private static ProblemDetails Create(int status, string title, string? detail) =>
        new() { Status = status, Title = title, Detail = detail };

    private static string ToCamelCase(string propertyName)
    {
        var name = propertyName.Contains('.') ? propertyName[(propertyName.LastIndexOf('.') + 1)..] : propertyName;
        return name.Length == 0 ? name : char.ToLowerInvariant(name[0]) + name[1..];
    }
}
