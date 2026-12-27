using System;

namespace LedgerLink.Interface
{
    public interface ICurrentTenantService
    {
        Guid ShopId { get; }
        Guid UserId { get; }
        string Role { get; }
        string Email { get; }
    }
}
