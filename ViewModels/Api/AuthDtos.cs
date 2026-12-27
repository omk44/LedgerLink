using System;
using System.ComponentModel.DataAnnotations;

namespace LedgerLink.ViewModels.Api
{
    public record ApiLoginRequest(
        [Required, EmailAddress] string Email,
        [Required] string Password
    );

    public record ApiRegisterShopRequest(
        [Required, StringLength(100)] string ShopName,
        [Required, EmailAddress, StringLength(100)] string ShopEmail,
        [StringLength(15)] string? PhoneNumber,
        [StringLength(200)] string? Address,
        [Required, StringLength(100)] string AdminName,
        [Required, EmailAddress, StringLength(100)] string AdminEmail,
        [Required, StringLength(100, MinimumLength = 6)] string Password
    );

    public record ApiAddAdminRequest(
        [Required, StringLength(100)] string FullName,
        [Required, EmailAddress, StringLength(100)] string Email,
        [Required, StringLength(100, MinimumLength = 8)]
        [RegularExpression(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$",
            ErrorMessage = "Password must contain uppercase, lowercase, number, and special character.")]
        string Password
    );

    public record ApiUserInfo(
        Guid Id,
        string FullName,
        string Email,
        string Role,
        Guid ShopId,
        string ShopName
    );

    public record ApiAuthResponse(
        string AccessToken,
        DateTime ExpiresAtUtc,
        ApiUserInfo User
    );

    public record ApiTeamMemberDto(
        Guid Id,
        string FullName,
        string Email,
        string Role,
        bool IsActive,
        DateTime CreatedAt,
        DateTime? LastLoginAt
    );

    public record ApiUpdateAdminProfileRequest(
        [Required, StringLength(100)] string FullName,
        [Required, EmailAddress, StringLength(100)] string Email,
        [StringLength(100, MinimumLength = 8)]
        [RegularExpression(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$",
            ErrorMessage = "Password must contain uppercase, lowercase, number, and special character.")]
        string? NewPassword
    );

    public record ApiShopDto(
        Guid Id,
        string ShopName,
        string ShopEmail,
        string? PhoneNumber,
        string? Address,
        string SubscriptionPlan,
        bool IsActive,
        DateTime CreatedAt,
        DateTime? SubscriptionExpiryDate
    );

    public record ApiUpdateShopRequest(
        [Required, StringLength(100)] string ShopName,
        [Required, EmailAddress, StringLength(100)] string ShopEmail,
        [StringLength(15)] string? PhoneNumber,
        [StringLength(200)] string? Address
    );

    public record ApiForgotPasswordRequest(
        [Required, EmailAddress] string Email
    );

    public record ApiResetPasswordRequest(
        [Required] string Token,
        [Required, EmailAddress] string Email,
        [Required, StringLength(100, MinimumLength = 8)]
        [RegularExpression(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$",
            ErrorMessage = "Password must contain uppercase, lowercase, number, and special character.")]
        string NewPassword
    );
}
