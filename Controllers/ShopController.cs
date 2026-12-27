using System;
using System.Threading.Tasks;
using LedgerLink.Filters;
using LedgerLink.Interface;
using LedgerLink.Models;
using LedgerLink.ViewModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LedgerLink.Controllers
{
    public class ShopController : Controller
    {
        private readonly IShopRepo _shopRepo;
        private readonly IAdminRepo _adminRepo;

        public ShopController(IShopRepo shopRepo, IAdminRepo adminRepo)
        {
            _shopRepo = shopRepo;
            _adminRepo = adminRepo;
        }

        // GET: /Shop/Register
        [HttpGet]
        public IActionResult Register()
        {
            if (SessionAuthHelper.IsSessionAuthenticated(HttpContext.Session))
            {
                return RedirectToAction("Index", "Dashboard");
            }
            return View();
        }

        // POST: /Shop/Register
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Register(ShopRegistrationViewModel model)
        {
            if (!ModelState.IsValid)
            {
                return View(model);
            }

            try
            {
                var normalizedAdminEmail = model.AdminEmail.Trim().ToLowerInvariant();

                // Application-level check (also enforced by DB unique index IX_Admins_Email)
                if (await _adminRepo.EmailExistsAsync(normalizedAdminEmail))
                {
                    ModelState.AddModelError("AdminEmail", "An account with this email already exists.");
                    return View(model);
                }

                // Create new shop
                var shop = new Shop
                {
                    Id = Guid.NewGuid(),
                    ShopName = model.ShopName.Trim(),
                    ShopEmail = model.ShopEmail.Trim().ToLowerInvariant(),
                    PhoneNumber = model.PhoneNumber?.Trim(),
                    Address = model.Address?.Trim(),
                    SubscriptionPlan = "Free", // Default to free plan
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow,
                    SubscriptionExpiryDate = DateTime.UtcNow.AddDays(30) // 30-day free trial
                };

                // Create Owner account for the shop
                var owner = new Admin
                {
                    Id = Guid.NewGuid(),
                    Email = normalizedAdminEmail,
                    FullName = model.AdminName.Trim(),
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(model.Password),
                    ShopId = shop.Id,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow,
                    Role = "Owner",
                    CreatedByAdminId = null,
                    FailedLoginAttempts = 0
                };

                await _shopRepo.RegisterShopWithOwnerAsync(shop, owner);

                // Sign in the newly registered Owner immediately ("signup first, then use")
                SessionAuthHelper.SetAuthenticatedSession(HttpContext.Session, owner, shop);
                TempData["SuccessMessage"] = $"Welcome to LedgerLink! '{shop.ShopName}' is registered and ready to use.";
                return RedirectToAction("Index", "Dashboard");
            }
            catch (DbUpdateException)
            {
                ModelState.AddModelError("AdminEmail", "An account with this email already exists.");
                return View(model);
            }
            catch (Exception)
            {
                ModelState.AddModelError("", "An error occurred during registration. Please try again.");
                return View(model);
            }
        }
    }
}
