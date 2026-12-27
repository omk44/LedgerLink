using System;
using System.Threading.Tasks;
using LedgerLink.Models;

namespace LedgerLink.Interface
{
    public interface IJwtTokenService
    {
        string GenerateAccessToken(Admin admin, Shop? shop);
        Task<string> CreateRefreshTokenAsync(Guid adminId);
        Task<(Admin Admin, string NewRefreshToken)?> RotateRefreshTokenAsync(string rawRefreshToken);
        Task RevokeRefreshTokenAsync(string rawRefreshToken);
    }
}
