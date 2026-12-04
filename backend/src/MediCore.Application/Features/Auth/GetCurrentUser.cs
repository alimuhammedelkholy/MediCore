using MediatR;
using MediCore.Application.Common.Exceptions;
using MediCore.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MediCore.Application.Features.Auth;

public sealed record GetCurrentUserQuery : IRequest<CurrentUserDto>;

public sealed class GetCurrentUserQueryHandler(IAppDbContext db, ICurrentUser currentUser)
    : IRequestHandler<GetCurrentUserQuery, CurrentUserDto>
{
    public async Task<CurrentUserDto> Handle(GetCurrentUserQuery request, CancellationToken cancellationToken)
    {
        var id = currentUser.UserId ?? throw new UnauthorizedException();

        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id && u.IsActive, cancellationToken)
            ?? throw new UnauthorizedException("The session is no longer valid.");

        return CurrentUserDto.From(user);
    }
}
