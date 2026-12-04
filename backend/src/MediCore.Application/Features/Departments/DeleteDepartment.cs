using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Departments;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Departments;

public sealed record DeleteDepartmentCommand(Guid Id) : IRequest;

public sealed class DeleteDepartmentCommandHandler(IAppDbContext db) : IRequestHandler<DeleteDepartmentCommand>
{
    public async Task Handle(DeleteDepartmentCommand request, CancellationToken cancellationToken)
    {
        var department = await db.Departments.FirstOrDefaultAsync(d => d.Id == request.Id, cancellationToken)
            ?? throw new NotFoundException(nameof(Department), request.Id);

        if (await db.Doctors.AnyAsync(d => d.DepartmentId == department.Id, cancellationToken))
            throw new ConflictException("This department still has doctors. Move or remove them first.");

        db.Departments.Remove(department);
        await db.SaveChangesAsync(cancellationToken);
    }
}
