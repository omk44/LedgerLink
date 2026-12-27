using System;
using System.Security.Cryptography;
using LedgerLink.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace LedgerLink.Filters
{
    /// <summary>
    /// Shared session helpers for authenticating and scoping Shop Owners and Admins.
    /// </summary>
    public static class SessionAuthHelper
    {
        public static string GenerateSecureToken(Guid adminId)
        {
            var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
            var randomBytes = new byte[32];
            using (var rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(randomBytes);
            }
            var randomString = Convert.ToBase64String(randomBytes);
            return $"ADMIN_{adminId}_{timestamp}_{randomString}";
        }

        public static bool IsValidAdminToken(string token, out bool isExpired)
        {
            isExpired = false;

            if (string.IsNullOrEmpty(token) || !token.StartsWith("ADMIN_"))
                return false;

            var parts = token.Split('_');
            if (parts.Length < 4)
                return false;

            if (long.TryParse(parts[2], out long timestamp))
            {
                var tokenTime = DateTimeOffset.FromUnixTimeSeconds(timestamp);
                var expiry = tokenTime.AddMinutes(30);
                if (DateTime.UtcNow > expiry)
                {
                    isExpired = true;
                    return false;
                }
            }
            else
            {
                return false;
            }

            return true;
        }

        public static bool IsSessionAuthenticated(ISession session)
        {
            var sessionToken = session.GetString("AdminToken");
            var sessionExpiry = session.GetString("SessionExpiry");
            var sessionUserId = session.GetString("UserId");
            var sessionShopId = session.GetString("ShopId");

            if (string.IsNullOrEmpty(sessionToken) ||
                string.IsNullOrEmpty(sessionExpiry) ||
                string.IsNullOrEmpty(sessionUserId) ||
                string.IsNullOrEmpty(sessionShopId))
            {
                return false;
            }

            if (DateTime.TryParse(sessionExpiry, out var expiry) && expiry < DateTime.UtcNow)
            {
                ClearSession(session);
                return false;
            }

            if (!IsValidAdminToken(sessionToken, out bool isExpired) || isExpired)
            {
                ClearSession(session);
                return false;
            }

            return true;
        }

        public static void SetAuthenticatedSession(ISession session, Admin admin, Shop? shop)
        {
            var adminToken = GenerateSecureToken(admin.Id);
            var sessionExpiry = DateTime.UtcNow.AddMinutes(30);

            session.SetString("AdminToken", adminToken);
            session.SetString("SessionExpiry", sessionExpiry.ToString("O"));
            session.SetString("UserId", admin.Id.ToString());
            session.SetString("ShopId", admin.ShopId.ToString());
            session.SetString("AdminEmail", admin.Email);
            session.SetString("AdminName", admin.FullName);
            session.SetString("AdminRole", admin.Role);
            session.SetString("ShopName", shop?.ShopName ?? "LedgerLink");
            session.SetString("ShopPhoneNumber", shop?.PhoneNumber ?? string.Empty);
            session.SetString("IsAdminLoggedIn", "true");
        }

        public static void ClearSession(ISession session)
        {
            session.Remove("AdminToken");
            session.Remove("SessionExpiry");
            session.Remove("UserId");
            session.Remove("ShopId");
            session.Remove("IsAdminLoggedIn");
            session.Remove("AdminEmail");
            session.Remove("AdminName");
            session.Remove("AdminRole");
            session.Remove("ShopName");
            session.Remove("ShopPhoneNumber");
        }

        public static Guid GetShopId(ISession session)
        {
            var shopId = session.GetString("ShopId");
            if (string.IsNullOrEmpty(shopId) || !Guid.TryParse(shopId, out var parsedShopId))
            {
                throw new InvalidOperationException("ShopId not found in session");
            }
            return parsedShopId;
        }

        public static Guid GetUserId(ISession session)
        {
            var userId = session.GetString("UserId");
            if (string.IsNullOrEmpty(userId) || !Guid.TryParse(userId, out var parsedUserId))
            {
                throw new InvalidOperationException("UserId not found in session");
            }
            return parsedUserId;
        }
    }

    /// <summary>
    /// Ensures the user is authenticated as either a Shop Owner or Shop Admin.
    /// </summary>
    [AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
    public class RequireShopAuthAttribute : ActionFilterAttribute
    {
        public override void OnActionExecuting(ActionExecutingContext context)
        {
            var session = context.HttpContext.Session;
            if (!SessionAuthHelper.IsSessionAuthenticated(session))
            {
                if (IsJsonOrAjaxRequest(context.HttpContext.Request))
                {
                    context.Result = new UnauthorizedResult();
                }
                else
                {
                    context.Result = new RedirectToActionResult("Login", "Account", null);
                }
                return;
            }

            base.OnActionExecuting(context);
        }

        protected static bool IsJsonOrAjaxRequest(HttpRequest request)
        {
            var accept = request.Headers["Accept"].ToString();
            var contentType = request.ContentType ?? string.Empty;
            var requestedWith = request.Headers["X-Requested-With"].ToString();

            return requestedWith.Equals("XMLHttpRequest", StringComparison.OrdinalIgnoreCase) ||
                   contentType.Contains("application/json", StringComparison.OrdinalIgnoreCase) ||
                   accept.Contains("application/json", StringComparison.OrdinalIgnoreCase);
        }
    }

    /// <summary>
    /// Ensures the authenticated user has the "Owner" role for the current shop.
    /// </summary>
    [AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
    public sealed class RequireShopOwnerAttribute : RequireShopAuthAttribute
    {
        public override void OnActionExecuting(ActionExecutingContext context)
        {
            base.OnActionExecuting(context);
            if (context.Result != null)
            {
                return;
            }

            var role = context.HttpContext.Session.GetString("AdminRole");
            if (!string.Equals(role, "Owner", StringComparison.Ordinal))
            {
                if (IsJsonOrAjaxRequest(context.HttpContext.Request))
                {
                    context.Result = new ForbidResult();
                    return;
                }

                if (context.Controller is Controller controller)
                {
                    controller.TempData["ErrorMessage"] = "Access denied. Only the Shop Owner can manage admins.";
                }
                context.Result = new RedirectToActionResult("Index", "Dashboard", null);
            }
        }
    }
}
