using System;
using System.Linq;
using System.Threading.Tasks;
using LedgerLink.Interface;
using LedgerLink.Models;
using LedgerLink.ViewModels.Api;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace LedgerLink.Controllers.Api
{
    [ApiController]
    [Route("api/auth")]
    public class AuthApiController : ControllerBase
    {
        private const string RefreshCookieName = "ledgerlink_refresh_token";

        private readonly IAdminRepo _adminRepo;
        private readonly IShopRepo _shopRepo;
        private readonly IJwtTokenService _jwtService;
        private readonly ICurrentTenantService _tenant;
        private readonly IEmailService _emailService;
        private readonly IConfiguration _configuration;
        private readonly IWebHostEnvironment _env;

        public AuthApiController(
            IAdminRepo adminRepo,
            IShopRepo shopRepo,
            IJwtTokenService jwtService,
            ICurrentTenantService tenant,
            IEmailService emailService,
            IConfiguration configuration,
            IWebHostEnvironment env)
        {
            _adminRepo = adminRepo;
            _shopRepo = shopRepo;
            _jwtService = jwtService;
            _tenant = tenant;
            _emailService = emailService;
            _configuration = configuration;
            _env = env;
        }

        [AllowAnonymous]
        [HttpPost("register-shop")]
        public async Task<ActionResult<ApiAuthResponse>> RegisterShop([FromBody] ApiRegisterShopRequest request)
        {
            var normalizedAdminEmail = request.AdminEmail.Trim().ToLowerInvariant();
            if (await _adminRepo.EmailExistsAsync(normalizedAdminEmail))
            {
                return Conflict(new { message = "An account with this email already exists." });
            }

            var shop = new Shop
            {
                Id = Guid.NewGuid(),
                ShopName = request.ShopName.Trim(),
                ShopEmail = request.ShopEmail.Trim().ToLowerInvariant(),
                PhoneNumber = request.PhoneNumber?.Trim(),
                Address = request.Address?.Trim(),
                SubscriptionPlan = "Free",
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                SubscriptionExpiryDate = DateTime.UtcNow.AddDays(30)
            };

            var owner = new Admin
            {
                Id = Guid.NewGuid(),
                ShopId = shop.Id,
                Email = normalizedAdminEmail,
                FullName = request.AdminName.Trim(),
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                Role = "Owner",
                CreatedByAdminId = null,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                FailedLoginAttempts = 0
            };

            try
            {
                await _shopRepo.RegisterShopWithOwnerAsync(shop, owner);
            }
            catch (DbUpdateException)
            {
                return Conflict(new { message = "An account with this email already exists." });
            }

            var accessToken = _jwtService.GenerateAccessToken(owner, shop);
            var refreshToken = await _jwtService.CreateRefreshTokenAsync(owner.Id);
            SetRefreshTokenCookie(refreshToken);

            return Ok(BuildAuthResponse(accessToken, owner, shop));
        }

        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<ActionResult<ApiAuthResponse>> Login([FromBody] ApiLoginRequest request)
        {
            var admin = await _adminRepo.GetByEmailAsync(request.Email);
            if (admin == null)
            {
                return Unauthorized(new { message = "Invalid email or password." });
            }

            if (admin.IsLockedOut)
            {
                var remainingMinutes = Math.Max(1, (int)(admin.LockoutEnd!.Value - DateTime.UtcNow).TotalMinutes);
                return StatusCode(StatusCodes.Status423Locked, new
                {
                    message = $"Account is locked due to too many failed attempts. Try again in {remainingMinutes} minutes."
                });
            }

            if (!admin.IsActive)
            {
                return Unauthorized(new { message = "This account has been deactivated. Contact your shop owner." });
            }

            var shop = admin.Shop ?? await _shopRepo.GetByIdAsync(admin.ShopId);
            if (shop == null || !shop.IsActive)
            {
                return Unauthorized(new { message = "This shop account is currently inactive." });
            }

            if (!BCrypt.Net.BCrypt.Verify(request.Password, admin.PasswordHash))
            {
                await _adminRepo.IncrementFailedLoginAsync(admin);
                return Unauthorized(new { message = "Invalid email or password." });
            }

            await _adminRepo.ResetFailedLoginAsync(admin);

            var accessToken = _jwtService.GenerateAccessToken(admin, shop);
            var refreshToken = await _jwtService.CreateRefreshTokenAsync(admin.Id);
            SetRefreshTokenCookie(refreshToken);

            return Ok(BuildAuthResponse(accessToken, admin, shop));
        }

        [AllowAnonymous]
        [HttpPost("refresh")]
        public async Task<ActionResult<ApiAuthResponse>> Refresh()
        {
            if (!Request.Cookies.TryGetValue(RefreshCookieName, out var rawRefreshToken) ||
                string.IsNullOrWhiteSpace(rawRefreshToken))
            {
                return Unauthorized(new { message = "Missing refresh token." });
            }

            var rotated = await _jwtService.RotateRefreshTokenAsync(rawRefreshToken);
            if (rotated == null)
            {
                Response.Cookies.Delete(RefreshCookieName);
                return Unauthorized(new { message = "Invalid or expired refresh token." });
            }

            var (admin, newRefreshToken) = rotated.Value;
            var accessToken = _jwtService.GenerateAccessToken(admin, admin.Shop);
            SetRefreshTokenCookie(newRefreshToken);

            return Ok(BuildAuthResponse(accessToken, admin, admin.Shop));
        }

        [AllowAnonymous]
        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            if (Request.Cookies.TryGetValue(RefreshCookieName, out var rawRefreshToken) &&
                !string.IsNullOrWhiteSpace(rawRefreshToken))
            {
                await _jwtService.RevokeRefreshTokenAsync(rawRefreshToken);
            }

            Response.Cookies.Delete(RefreshCookieName);
            return Ok(new { message = "Logged out successfully." });
        }

        [AllowAnonymous]
        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword([FromBody] ApiForgotPasswordRequest request)
        {
            var admin = await _adminRepo.GetByEmailAsync(request.Email);
            if (admin != null && admin.IsActive)
            {
                var bytes = new byte[32];
                using (var rng = System.Security.Cryptography.RandomNumberGenerator.Create())
                {
                    rng.GetBytes(bytes);
                }
                var token = Convert.ToBase64String(bytes).Replace("+", "-").Replace("/", "_").Replace("=", "");
                await _adminRepo.SetPasswordResetTokenAsync(admin, token, DateTime.UtcNow.AddHours(1));

                var origin = Request.Headers.Origin.ToString();
                var baseUrl = string.IsNullOrWhiteSpace(origin) ? $"{Request.Scheme}://{Request.Host}" : origin;
                var resetUrl = $"{baseUrl}/reset-password?token={Uri.EscapeDataString(token)}&email={Uri.EscapeDataString(admin.Email)}";

                await _emailService.SendPasswordResetEmailAsync(admin.Email, admin.FullName, resetUrl);
            }

            return Ok(new { message = "If an account with that email exists, password reset instructions have been sent." });
        }

        [AllowAnonymous]
        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword([FromBody] ApiResetPasswordRequest request)
        {
            var admin = await _adminRepo.GetByPasswordResetTokenAsync(request.Token);
            if (admin == null || !string.Equals(admin.Email, request.Email.Trim(), StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new { message = "Invalid or expired password reset link." });
            }

            var newHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            await _adminRepo.ResetPasswordAsync(admin, newHash);
            return Ok(new { message = "Your password has been reset successfully. You can now sign in." });
        }

        [Authorize]
        [HttpGet("me")]
        public async Task<ActionResult<ApiUserInfo>> Me()
        {
            var admin = await _adminRepo.GetByIdAndShopAsync(_tenant.UserId, _tenant.ShopId);
            if (admin == null || !admin.IsActive)
            {
                return Unauthorized();
            }

            var shop = await _shopRepo.GetByIdAsync(_tenant.ShopId);
            return Ok(new ApiUserInfo(
                admin.Id,
                admin.FullName,
                admin.Email,
                admin.Role,
                admin.ShopId,
                shop?.ShopName ?? "LedgerLink"
            ));
        }

        [Authorize(Roles = "Owner")]
        [HttpGet("team")]
        public async Task<IActionResult> GetTeam()
        {
            var admins = await _adminRepo.GetAdminsByShopIdAsync(_tenant.ShopId);
            var dto = admins.Select(a => new ApiTeamMemberDto(
                a.Id,
                a.FullName,
                a.Email,
                a.Role,
                a.IsActive,
                a.CreatedAt,
                a.LastLoginAt
            ));
            return Ok(dto);
        }

        [Authorize(Roles = "Owner")]
        [HttpPost("team")]
        public async Task<IActionResult> AddAdmin([FromBody] ApiAddAdminRequest request)
        {
            var normalizedEmail = request.Email.Trim().ToLowerInvariant();
            if (await _adminRepo.EmailExistsAsync(normalizedEmail))
            {
                return Conflict(new { message = "An account with this email already exists." });
            }

            var newAdmin = new Admin
            {
                Id = Guid.NewGuid(),
                ShopId = _tenant.ShopId,
                Email = normalizedEmail,
                FullName = request.FullName.Trim(),
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                Role = "Admin",
                CreatedByAdminId = _tenant.UserId,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                FailedLoginAttempts = 0
            };

            try
            {
                await _adminRepo.CreateAsync(newAdmin);
            }
            catch (DbUpdateException)
            {
                return Conflict(new { message = "An account with this email already exists." });
            }

            return CreatedAtAction(nameof(GetTeam), new ApiTeamMemberDto(
                newAdmin.Id,
                newAdmin.FullName,
                newAdmin.Email,
                newAdmin.Role,
                newAdmin.IsActive,
                newAdmin.CreatedAt,
                newAdmin.LastLoginAt
            ));
        }

        [Authorize(Roles = "Owner")]
        [HttpPost("team/{id:guid}/toggle-status")]
        public async Task<IActionResult> ToggleTeamMemberStatus(Guid id)
        {
            var target = await _adminRepo.GetByIdAndShopAsync(id, _tenant.ShopId);
            if (target == null)
            {
                return NotFound(new { message = "Admin not found in your shop." });
            }

            if (target.Id == _tenant.UserId || string.Equals(target.Role, "Owner", StringComparison.Ordinal))
            {
                return BadRequest(new { message = "You cannot deactivate a Shop Owner account." });
            }

            target.IsActive = !target.IsActive;
            await _adminRepo.UpdateAsync(target);

            return Ok(new { id = target.Id, isActive = target.IsActive });
        }

        [Authorize(Roles = "Owner")]
        [HttpPut("team/{id:guid}")]
        public async Task<ActionResult<ApiTeamMemberDto>> UpdateTeamMember(
            Guid id,
            [FromBody] ApiUpdateAdminProfileRequest request)
        {
            var target = await _adminRepo.GetByIdAndShopAsync(id, _tenant.ShopId);
            if (target == null)
            {
                return NotFound(new { message = "Admin not found in your shop." });
            }

            var normalizedEmail = request.Email.Trim().ToLowerInvariant();
            if (!string.Equals(target.Email, normalizedEmail, StringComparison.OrdinalIgnoreCase) &&
                await _adminRepo.EmailExistsAsync(normalizedEmail))
            {
                return Conflict(new { message = "An account with this email already exists." });
            }

            target.FullName = request.FullName.Trim();
            target.Email = normalizedEmail;
            if (!string.IsNullOrWhiteSpace(request.NewPassword))
            {
                target.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            }

            try
            {
                await _adminRepo.UpdateAsync(target);
            }
            catch (DbUpdateException)
            {
                return Conflict(new { message = "An account with this email already exists." });
            }

            return Ok(new ApiTeamMemberDto(
                target.Id,
                target.FullName,
                target.Email,
                target.Role,
                target.IsActive,
                target.CreatedAt,
                target.LastLoginAt
            ));
        }

        [Authorize]
        [HttpPut("profile")]
        public async Task<ActionResult<ApiAuthResponse>> UpdateMyProfile([FromBody] ApiUpdateAdminProfileRequest request)
        {
            var admin = await _adminRepo.GetByIdAndShopAsync(_tenant.UserId, _tenant.ShopId);
            if (admin == null || !admin.IsActive)
            {
                return Unauthorized();
            }

            var normalizedEmail = request.Email.Trim().ToLowerInvariant();
            if (!string.Equals(admin.Email, normalizedEmail, StringComparison.OrdinalIgnoreCase) &&
                await _adminRepo.EmailExistsAsync(normalizedEmail))
            {
                return Conflict(new { message = "An account with this email already exists." });
            }

            admin.FullName = request.FullName.Trim();
            admin.Email = normalizedEmail;
            if (!string.IsNullOrWhiteSpace(request.NewPassword))
            {
                admin.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            }

            try
            {
                await _adminRepo.UpdateAsync(admin);
            }
            catch (DbUpdateException)
            {
                return Conflict(new { message = "An account with this email already exists." });
            }

            var shop = await _shopRepo.GetByIdAsync(_tenant.ShopId);
            var accessToken = _jwtService.GenerateAccessToken(admin, shop);
            return Ok(BuildAuthResponse(accessToken, admin, shop));
        }

        [Authorize]
        [HttpGet("shop")]
        public async Task<ActionResult<ApiShopDto>> GetShop()
        {
            var shop = await _shopRepo.GetByIdAsync(_tenant.ShopId);
            if (shop == null)
            {
                return NotFound(new { message = "Shop not found." });
            }

            return Ok(new ApiShopDto(
                shop.Id,
                shop.ShopName,
                shop.ShopEmail,
                shop.PhoneNumber,
                shop.Address,
                shop.SubscriptionPlan,
                shop.IsActive,
                shop.CreatedAt,
                shop.SubscriptionExpiryDate
            ));
        }

        [Authorize(Roles = "Owner")]
        [HttpPut("shop")]
        public async Task<ActionResult<ApiShopDto>> UpdateShop([FromBody] ApiUpdateShopRequest request)
        {
            var shop = await _shopRepo.GetByIdAsync(_tenant.ShopId);
            if (shop == null)
            {
                return NotFound(new { message = "Shop not found." });
            }

            shop.ShopName = request.ShopName.Trim();
            shop.ShopEmail = request.ShopEmail.Trim().ToLowerInvariant();
            shop.PhoneNumber = request.PhoneNumber?.Trim();
            shop.Address = request.Address?.Trim();

            await _shopRepo.UpdateAsync(shop);

            return Ok(new ApiShopDto(
                shop.Id,
                shop.ShopName,
                shop.ShopEmail,
                shop.PhoneNumber,
                shop.Address,
                shop.SubscriptionPlan,
                shop.IsActive,
                shop.CreatedAt,
                shop.SubscriptionExpiryDate
            ));
        }

        private ApiAuthResponse BuildAuthResponse(string accessToken, Admin admin, Shop? shop)
        {
            var expiryMinutes = int.TryParse(_configuration["JwtSettings:AccessTokenMinutes"], out var mins) ? mins : 15;
            return new ApiAuthResponse(
                AccessToken: accessToken,
                ExpiresAtUtc: DateTime.UtcNow.AddMinutes(expiryMinutes),
                User: new ApiUserInfo(
                    admin.Id,
                    admin.FullName,
                    admin.Email,
                    admin.Role,
                    admin.ShopId,
                    shop?.ShopName ?? "LedgerLink"
                )
            );
        }

        private void SetRefreshTokenCookie(string refreshToken)
        {
            var refreshDays = int.TryParse(_configuration["JwtSettings:RefreshTokenDays"], out var days) ? days : 7;
            var isProdNonDocker = _env.IsProduction() &&
                Environment.GetEnvironmentVariable("DOTNET_RUNNING_IN_CONTAINER") != "true";

            Response.Cookies.Append(RefreshCookieName, refreshToken, new CookieOptions
            {
                HttpOnly = true,
                Secure = isProdNonDocker,
                SameSite = isProdNonDocker ? SameSiteMode.None : SameSiteMode.Lax,
                Expires = DateTimeOffset.UtcNow.AddDays(refreshDays),
                Path = "/api/auth"
            });
        }
    }
}
