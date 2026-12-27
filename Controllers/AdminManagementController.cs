using System;
using System.Security.Cryptography;
using System.Threading.Tasks;
using LedgerLink.Filters;
using LedgerLink.Interface;
using LedgerLink.Models;
using LedgerLink.ViewModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LedgerLink.Controllers
{
    public class AdminManagementController : Controller
    {
        private readonly IAdminRepo _adminRepo;
        private readonly IEmailService _emailService;

        public AdminManagementController(IAdminRepo adminRepo, IEmailService emailService)
        {
            _adminRepo = adminRepo;
            _emailService = emailService;
        }

        // GET: /AdminManagement/Team (Owner only)
        [RequireShopOwner]
        public async Task<IActionResult> Team()
        {
            var shopId = SessionAuthHelper.GetShopId(HttpContext.Session);
            var currentUserId = SessionAuthHelper.GetUserId(HttpContext.Session);
            var admins = await _adminRepo.GetAdminsByShopIdAsync(shopId);

            ViewBag.CurrentUserId = currentUserId;
            return View(admins);
        }

        // GET: /AdminManagement/AddAdmin (Owner only)
        [RequireShopOwner]
        public IActionResult AddAdmin()
        {
            return View();
        }

        // POST: /AdminManagement/AddAdmin (Owner only)
        [HttpPost]
        [ValidateAntiForgeryToken]
        [RequireShopOwner]
        public async Task<IActionResult> AddAdmin(AddShopAdminViewModel model)
        {
            if (!ModelState.IsValid)
            {
                return View(model);
            }

            var normalizedEmail = model.Email.Trim().ToLowerInvariant();
            if (await _adminRepo.EmailExistsAsync(normalizedEmail))
            {
                ModelState.AddModelError("Email", "An account with this email already exists.");
                return View(model);
            }

            var shopId = SessionAuthHelper.GetShopId(HttpContext.Session);
            var ownerId = SessionAuthHelper.GetUserId(HttpContext.Session);

            var newAdmin = new Admin
            {
                Id = Guid.NewGuid(),
                ShopId = shopId,
                Email = normalizedEmail,
                FullName = model.FullName.Trim(),
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(model.Password),
                Role = "Admin",
                CreatedByAdminId = ownerId,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                FailedLoginAttempts = 0
            };

            try
            {
                await _adminRepo.CreateAsync(newAdmin);
                TempData["Success"] = $"Admin '{newAdmin.FullName}' ({newAdmin.Email}) has been added to your shop.";
                return RedirectToAction(nameof(Team));
            }
            catch (DbUpdateException)
            {
                ModelState.AddModelError("Email", "An account with this email already exists.");
                return View(model);
            }
        }

        // POST: /AdminManagement/ToggleStatus (Owner only)
        [HttpPost]
        [ValidateAntiForgeryToken]
        [RequireShopOwner]
        public async Task<IActionResult> ToggleStatus(Guid id)
        {
            var shopId = SessionAuthHelper.GetShopId(HttpContext.Session);
            var currentUserId = SessionAuthHelper.GetUserId(HttpContext.Session);

            var targetAdmin = await _adminRepo.GetByIdAndShopAsync(id, shopId);
            if (targetAdmin == null)
            {
                TempData["Error"] = "Admin not found in your shop.";
                return RedirectToAction(nameof(Team));
            }

            if (targetAdmin.Id == currentUserId || string.Equals(targetAdmin.Role, "Owner", StringComparison.Ordinal))
            {
                TempData["Error"] = "You cannot deactivate a Shop Owner account.";
                return RedirectToAction(nameof(Team));
            }

            targetAdmin.IsActive = !targetAdmin.IsActive;
            await _adminRepo.UpdateAsync(targetAdmin);

            TempData["Success"] = targetAdmin.IsActive
                ? $"Admin '{targetAdmin.FullName}' has been activated."
                : $"Admin '{targetAdmin.FullName}' has been deactivated.";

            return RedirectToAction(nameof(Team));
        }

        // GET: /AdminManagement/ForgotPassword
        public IActionResult ForgotPassword()
        {
            return View();
        }

        // POST: /AdminManagement/ForgotPassword
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> ForgotPassword(ForgotPasswordViewModel model)
        {
            if (ModelState.IsValid)
            {
                var admin = await _adminRepo.GetByEmailAsync(model.Email);

                if (admin != null && admin.IsActive)
                {
                    // Generate password reset token
                    var token = GenerateSecureToken();
                    var expiry = DateTime.UtcNow.AddHours(1); // Token valid for 1 hour

                    await _adminRepo.SetPasswordResetTokenAsync(admin, token, expiry);

                    // Generate reset URL
                    var resetUrl = Url.Action("ResetPassword", "AdminManagement", 
                        new { token = token, email = admin.Email }, Request.Scheme);

                    // Send email
                    var emailSent = await _emailService.SendPasswordResetEmailAsync(
                        admin.Email, 
                        admin.FullName, 
                        resetUrl ?? string.Empty);

                    if (emailSent)
                    {
                        TempData["Success"] = "Password reset instructions have been sent to your email.";
                    }
                    else
                    {
                        TempData["Error"] = "Failed to send password reset email. Please try again.";
                        return View(model);
                    }
                }
                else
                {
                    // Don't reveal that the email doesn't exist (security best practice)
                    TempData["Success"] = "If an account with that email exists, password reset instructions have been sent.";
                }

                return RedirectToAction("Login", "Account");
            }

            return View(model);
        }

        // GET: /AdminManagement/ResetPassword
        public async Task<IActionResult> ResetPassword(string token, string email)
        {
            if (string.IsNullOrEmpty(token) || string.IsNullOrEmpty(email))
            {
                TempData["Error"] = "Invalid password reset link.";
                return RedirectToAction("Login", "Account");
            }

            var admin = await _adminRepo.GetByPasswordResetTokenAsync(token);
            
            if (admin == null || admin.Email.ToLower() != email.ToLower())
            {
                TempData["Error"] = "Invalid or expired password reset link.";
                return RedirectToAction("Login", "Account");
            }

            var model = new ResetPasswordViewModel
            {
                Token = token,
                Email = email
            };

            return View(model);
        }

        // POST: /AdminManagement/ResetPassword
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> ResetPassword(ResetPasswordViewModel model)
        {
            if (ModelState.IsValid)
            {
                var admin = await _adminRepo.GetByPasswordResetTokenAsync(model.Token);

                if (admin == null || admin.Email.ToLower() != model.Email.ToLower())
                {
                    TempData["Error"] = "Invalid or expired password reset link.";
                    return RedirectToAction("Login", "Account");
                }

                // Hash new password and reset
                var newPasswordHash = BCrypt.Net.BCrypt.HashPassword(model.Password);
                await _adminRepo.ResetPasswordAsync(admin, newPasswordHash);

                TempData["Success"] = "Your password has been reset successfully! Please login.";
                return RedirectToAction("Login", "Account");
            }

            return View(model);
        }

        // Helper method to generate secure token
        private string GenerateSecureToken()
        {
            var randomBytes = new byte[32];
            using (var rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(randomBytes);
            }
            return Convert.ToBase64String(randomBytes).Replace("+", "-").Replace("/", "_").Replace("=", "");
        }
    }
}
