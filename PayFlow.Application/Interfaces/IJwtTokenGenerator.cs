using PayFlow.Domain.Entities;

namespace PayFlow.Application.Interfaces;

public interface IJwtTokenGenerator
{
    string GenerateToken(ApplicationUser user, IList<string> roles);
}
