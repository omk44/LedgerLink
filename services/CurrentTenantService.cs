using System;
using System.Security.Claims;
using LedgerLink.Interface;
using Microsoft.AspNetCore.Http;

namespace LedgerLink.Services
{
    public class CurrentTenantService : ICurrentTenantService
    {
        private readonly IHttpContextAccessor _httpContextAccessor;

        public CurrentTenantService(IHttpContextAccessor httpContextAccessor)
        {
            _httpContextAccessor = httpContextAccessor;
        }

        private ClaimsPrincipal User =>
            _httpContextAccessor.HttpContext?.User
            ?? throw new InvalidOperationException("No active HttpContext user.");

        public Guid ShopId
        {
            get
            {
                var value = User.FindFirst("shopId")?.Value;
                if (!Guid.TryParse(value, out var shopId))
                    throw new UnauthorizedAccessException("Missing or invalid shopId claim.");
                return shopId;
            }
        }

        public Guid UserId
        {
            get
            {
                var value = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (!Guid.TryParse(value, out var userId))
                    throw new UnauthorizedAccessException("Missing or invalid userId claim.");
                return userId;
            }
        }

        public string Role => User.FindFirstValue(ClaimTypes.Role) ?? "Admin";

        public string Email => User.FindFirstValue(ClaimTypes.Email) ?? string.Empty;
    }
}
