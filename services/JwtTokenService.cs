using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using LedgerLink.Data;
using LedgerLink.Interface;
using LedgerLink.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace LedgerLink.Services
{
    public class JwtTokenService : IJwtTokenService
    {
        private readonly AppDbContext _context;
        private readonly IConfiguration _configuration;

        public JwtTokenService(AppDbContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }

        public string GenerateAccessToken(Admin admin, Shop? shop)
        {
            var secretKey = _configuration["JwtSettings:SecretKey"]
                ?? throw new InvalidOperationException("JwtSettings:SecretKey is not configured.");
            var issuer = _configuration["JwtSettings:Issuer"] ?? "LedgerLink";
            var audience = _configuration["JwtSettings:Audience"] ?? "LedgerLinkClient";
            var expiryMinutes = int.TryParse(_configuration["JwtSettings:AccessTokenMinutes"], out var mins) ? mins : 15;

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
            {
                new(JwtRegisteredClaimNames.Sub, admin.Id.ToString()),
                new(JwtRegisteredClaimNames.Email, admin.Email),
                new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                new(ClaimTypes.NameIdentifier, admin.Id.ToString()),
                new(ClaimTypes.Name, admin.FullName),
                new(ClaimTypes.Role, admin.Role),
                new("shopId", admin.ShopId.ToString()),
                new("shopName", shop?.ShopName ?? "LedgerLink")
            };

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(expiryMinutes),
                signingCredentials: credentials);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        public async Task<string> CreateRefreshTokenAsync(Guid adminId)
        {
            var rawToken = GenerateRandomToken();
            var tokenHash = ComputeSha256(rawToken);
            var refreshDays = int.TryParse(_configuration["JwtSettings:RefreshTokenDays"], out var days) ? days : 7;

            var entity = new RefreshToken
            {
                Id = Guid.NewGuid(),
                AdminId = adminId,
                TokenHash = tokenHash,
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddDays(refreshDays)
            };

            _context.RefreshTokens.Add(entity);
            await _context.SaveChangesAsync();

            return rawToken;
        }

        public async Task<(Admin Admin, string NewRefreshToken)?> RotateRefreshTokenAsync(string rawRefreshToken)
        {
            if (string.IsNullOrWhiteSpace(rawRefreshToken))
                return null;

            var tokenHash = ComputeSha256(rawRefreshToken);
            var existing = await _context.RefreshTokens
                .Include(rt => rt.Admin)
                .ThenInclude(a => a!.Shop)
                .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash);

            if (existing == null || existing.Admin == null)
                return null;

            // Reuse detection: if an already-revoked refresh token is replayed, revoke all active tokens for this admin
            if (existing.IsRevoked)
            {
                var activeTokens = await _context.RefreshTokens
                    .Where(rt => rt.AdminId == existing.AdminId && rt.RevokedAt == null)
                    .ToListAsync();
                foreach (var active in activeTokens)
                {
                    active.RevokedAt = DateTime.UtcNow;
                }
                await _context.SaveChangesAsync();
                return null;
            }

            if (existing.IsExpired || !existing.Admin.IsActive || existing.Admin.Shop == null || !existing.Admin.Shop.IsActive)
                return null;

            var newRawToken = GenerateRandomToken();
            var newHash = ComputeSha256(newRawToken);
            var refreshDays = int.TryParse(_configuration["JwtSettings:RefreshTokenDays"], out var days) ? days : 7;

            existing.RevokedAt = DateTime.UtcNow;
            existing.ReplacedByTokenHash = newHash;

            _context.RefreshTokens.Add(new RefreshToken
            {
                Id = Guid.NewGuid(),
                AdminId = existing.AdminId,
                TokenHash = newHash,
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddDays(refreshDays)
            });

            await _context.SaveChangesAsync();
            return (existing.Admin, newRawToken);
        }

        public async Task RevokeRefreshTokenAsync(string rawRefreshToken)
        {
            if (string.IsNullOrWhiteSpace(rawRefreshToken))
                return;

            var tokenHash = ComputeSha256(rawRefreshToken);
            var existing = await _context.RefreshTokens
                .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash && rt.RevokedAt == null);

            if (existing != null)
            {
                existing.RevokedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
        }

        private static string GenerateRandomToken()
        {
            var bytes = new byte[64];
            using var rng = RandomNumberGenerator.Create();
            rng.GetBytes(bytes);
            return Convert.ToBase64String(bytes);
        }

        private static string ComputeSha256(string raw)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(raw));
            return Convert.ToHexString(bytes);
        }
    }
}
