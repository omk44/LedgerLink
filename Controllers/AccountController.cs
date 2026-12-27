using System;
using System.Threading.Tasks;
using LedgerLink.Filters;
using LedgerLink.Interface;
using LedgerLink.ViewModels;
using Microsoft.AspNetCore.Mvc;

namespace LedgerLink.Controllers
{
    public class AccountController : Controller
    {
        private readonly IAdminRepo _adminRepo;
        private readonly IShopRepo _shopRepo;
        
        public AccountController(IAdminRepo adminRepo, IShopRepo shopRepo)
        {
            _adminRepo = adminRepo;
            _shopRepo = shopRepo;
        }

        private bool IsAdminLoggedIn() =>
            SessionAuthHelper.IsSessionAuthenticated(HttpContext.Session);

        private void ClearSession() =>
            SessionAuthHelper.ClearSession(HttpContext.Session);

        // GET: /Account/Login - Displays the login form
        public IActionResult Login()
        {
            // If the admin is already logged in, redirect them to the home page.
            if (IsAdminLoggedIn())
            {
                return RedirectToAction("Index", "Dashboard");
            }

            return View(); // Return the Login view
        }

        // POST: /Account/Login - Handles login form submission
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Login(LoginViewModel model)
        {
            // Keep users on login page; do not redirect to a separate registration page.
            if (!await _adminRepo.HasAnyAdminAsync())
            {
                ModelState.AddModelError(string.Empty, "No admin account found. Please register your shop first.");
                return View(model);
            }

            // Check if the submitted model data is valid based on data annotations
            if (ModelState.IsValid)
            {
                var admin = await _adminRepo.GetByEmailAsync(model.Username);

                if (admin == null)
                {
                    ModelState.AddModelError(string.Empty, "Invalid email or password.");
                    return View(model);
                }

                // Check if account is locked
                if (admin.IsLockedOut)
                {
                    var remainingMinutes = (int)(admin.LockoutEnd!.Value - DateTime.UtcNow).TotalMinutes;
                    ModelState.AddModelError(string.Empty, 
                        $"Account is locked due to too many failed attempts. Try again in {remainingMinutes} minutes.");
                    return View(model);
                }

                // Check if account and shop are active
                if (!admin.IsActive)
                {
                    ModelState.AddModelError(string.Empty, "This account has been deactivated. Contact your shop owner.");
                    return View(model);
                }

                var shop = admin.Shop ?? await _shopRepo.GetByIdAsync(admin.ShopId);
                if (shop == null || !shop.IsActive)
                {
                    ModelState.AddModelError(string.Empty, "This shop account is currently inactive.");
                    return View(model);
                }

                // Validate password
                if (BCrypt.Net.BCrypt.Verify(model.Password, admin.PasswordHash))
                {
                    // Successful login - Reset failed attempts
                    await _adminRepo.ResetFailedLoginAsync(admin);

                    // Populate secure server-side session (includes ShopId and Role)
                    SessionAuthHelper.SetAuthenticatedSession(HttpContext.Session, admin, shop);

                    return RedirectToAction("Index", "Dashboard");
                }
                else
                {
                    // Failed login - Increment failed attempts
                    await _adminRepo.IncrementFailedLoginAsync(admin);

                    var remainingAttempts = 5 - admin.FailedLoginAttempts - 1;
                    
                    if (remainingAttempts > 0)
                    {
                        ModelState.AddModelError(string.Empty, 
                            $"Invalid email or password. {remainingAttempts} attempts remaining.");
                    }
                    else
                    {
                        ModelState.AddModelError(string.Empty, 
                            "Too many failed attempts. Account locked for 15 minutes.");
                    }
                }
            }

            // If model state is invalid or login failed, return to the login view with errors
            return View(model);
        }

        // GET: /Account/Logout - Logs out the admin
        public IActionResult Logout()
        {
            // Clear all session data to "log out" the admin
            ClearSession();
            
            return RedirectToAction("Login", "Account");
        }
    }
}
