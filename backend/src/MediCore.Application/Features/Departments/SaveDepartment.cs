using System.Text.Json.Serialization;
using FluentValidation;
using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Departments;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Departments;

public abstract record SaveDepartmentRequest
{
    public string Name { get; init; } = string.Empty;
    public int Capacity { get; init; }
    public string? Description { get; init; }
}

public sealed record CreateDepartmentCommand : SaveDepartmentRequest, IRequest<DepartmentDto>
{
    public string Code { get; init; } = string.Empty;
}

public sealed record UpdateDepartmentCommand : SaveDepartmentRequest, IRequest<DepartmentDto>
{
    /// <summary>Comes from the URL, never from the request body.</summary>
    [JsonIgnore]
    public Guid Id { get; init; }

    public bool IsActive { get; init; } = true;
}

public sealed class SaveDepartmentRequestValidator : AbstractValidator<SaveDepartmentRequest>
{
    public SaveDepartmentRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Capacity).InclusiveBetween(0, 10_000);
        RuleFor(x => x.Description).MaximumLength(500);
    }
}

public sealed class CreateDepartmentCommandValidator : AbstractValidator<CreateDepartmentCommand>
{
    public CreateDepartmentCommandValidator()
    {
        Include(new SaveDepartmentRequestValidator());
        RuleFor(x => x.Code).NotEmpty().MaximumLength(20).Matches("^[A-Za-z0-9-]+$")
            .WithMessage("The code can only contain letters, numbers and dashes.");
    }
}

public sealed class UpdateDepartmentCommandValidator : AbstractValidator<UpdateDepartmentCommand>
{
    public UpdateDepartmentCommandValidator() => Include(new SaveDepartmentRequestValidator());
}

public sealed class CreateDepartmentCommandHandler(IAppDbContext db)
    : IRequestHandler<CreateDepartmentCommand, DepartmentDto>
{
    public async Task<DepartmentDto> Handle(CreateDepartmentCommand request, CancellationToken cancellationToken)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        if (await db.Departments.AnyAsync(d => d.Code == code, cancellationToken))
            throw new ConflictException($"A department with the code '{code}' already exists.");

        var department = Department.Create(request.Name, code, request.Capacity, request.Description);
        db.Departments.Add(department);
        await db.SaveChangesAsync(cancellationToken);

        return DepartmentDto.From(department, doctorCount: 0);
    }
}

public sealed class UpdateDepartmentCommandHandler(IAppDbContext db)
    : IRequestHandler<UpdateDepartmentCommand, DepartmentDto>
{
    public async Task<DepartmentDto> Handle(UpdateDepartmentCommand request, CancellationToken cancellationToken)
    {
        var department = await db.Departments.FirstOrDefaultAsync(d => d.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Department), request.Id);

        department.Update(request.Name, request.Capacity, request.Description);
        if (request.IsActive)
            department.Activate();
        else
            department.Deactivate();

        await db.SaveChangesAsync(cancellationToken);

        var doctorCount = await db.Doctors.CountAsync(d => d.DepartmentId == department.Id, cancellationToken);
        return DepartmentDto.From(department, doctorCount);
    }
}
