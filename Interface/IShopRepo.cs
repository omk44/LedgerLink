using System;
using System.Threading.Tasks;
using LedgerLink.Models;

namespace LedgerLink.Interface
{
    public interface IShopRepo
    {
        Task<Shop?> GetByIdAsync(Guid id);
        Task<Shop> CreateAsync(Shop shop);
        Task<(Shop Shop, Admin Owner)> RegisterShopWithOwnerAsync(Shop shop, Admin owner);
        Task UpdateAsync(Shop shop);
    }
}
