using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace LedgerLink.ViewModels.Api
{
    public record PagedResultDto<T>(
        IEnumerable<T> Items,
        int PageNumber,
        int PageSize,
        int TotalItemCount,
        int PageCount
    );

    // --- Customers ---
    public record CustomerDto(
        Guid Id,
        string FullName,
        string PhoneNumber,
        string Email,
        string? Address,
        decimal CurrentBalance
    );

    public record CreateCustomerRequest(
        [Required, StringLength(100)] string FullName,
        [Required, RegularExpression(@"^\d{10}$", ErrorMessage = "Phone number must be exactly 10 digits.")] string PhoneNumber,
        [Required, EmailAddress, StringLength(100)] string Email,
        [StringLength(200)] string? Address
    );

    public record UpdateCustomerRequest(
        [Required, StringLength(100)] string FullName,
        [Required, RegularExpression(@"^\d{10}$", ErrorMessage = "Phone number must be exactly 10 digits.")] string PhoneNumber,
        [Required, EmailAddress, StringLength(100)] string Email,
        [StringLength(200)] string? Address
    );

    public record QrCodeResponse(
        Guid CustomerId,
        string CustomerName,
        string QrCodeBase64
    );

    // --- Products ---
    public record ProductDto(
        int Id,
        string Name,
        decimal Price,
        string? Description,
        decimal QuantityValue,
        string QuantityUnit
    );

    public record CreateProductRequest(
        [Required, StringLength(100)] string Name,
        [Range(0.01, 10000000.00)] decimal Price,
        [StringLength(500)] string? Description,
        [Required] decimal QuantityValue,
        [Required, StringLength(20)] string QuantityUnit
    );

    public record UpdateProductRequest(
        [Required, StringLength(100)] string Name,
        [Range(0.01, 10000000.00)] decimal Price,
        [StringLength(500)] string? Description,
        [Required] decimal QuantityValue,
        [Required, StringLength(20)] string QuantityUnit
    );

    // --- Festivals & Discount Rules ---
    public record FestivalDto(
        int Id,
        string Name,
        DateTime StartDate,
        DateTime EndDate,
        string? Description,
        bool IsActive
    );

    public record CreateFestivalRequest(
        [Required, StringLength(100)] string Name,
        [Required] DateTime StartDate,
        [Required] DateTime EndDate,
        [StringLength(500)] string? Description,
        bool IsActive
    );

    public record UpdateFestivalRequest(
        [Required, StringLength(100)] string Name,
        [Required] DateTime StartDate,
        [Required] DateTime EndDate,
        [StringLength(500)] string? Description,
        bool IsActive
    );

    public record DiscountRuleDto(
        int Id,
        int FestivalId,
        decimal DiscountPercentage,
        decimal MinCustomerCreditBalance,
        decimal MaxCustomerCreditBalance,
        decimal MinPurchaseAmount,
        string? Description
    );

    public record CreateDiscountRuleRequest(
        [Required] int FestivalId,
        [Range(0.01, 100.00)] decimal DiscountPercentage,
        [Range(0.00, 999999999.99)] decimal MinCustomerCreditBalance,
        [Range(0.00, 999999999.99)] decimal MaxCustomerCreditBalance,
        [Range(0.01, 999999999.99)] decimal MinPurchaseAmount,
        [StringLength(500)] string? Description
    );

    public record UpdateDiscountRuleRequest(
        [Required] int FestivalId,
        [Range(0.01, 100.00)] decimal DiscountPercentage,
        [Range(0.00, 999999999.99)] decimal MinCustomerCreditBalance,
        [Range(0.00, 999999999.99)] decimal MaxCustomerCreditBalance,
        [Range(0.01, 999999999.99)] decimal MinPurchaseAmount,
        [StringLength(500)] string? Description
    );

    // --- Transactions & Payments ---
    public record TransactionDto(
        int Id,
        Guid CustomerId,
        string CustomerName,
        int? ProductId,
        string? ProductName,
        int Quantity,
        string QuantityUnit,
        decimal UnitPrice,
        decimal TotalAmount,
        decimal DiscountPercentage,
        decimal DiscountAmount,
        decimal FinalAmount,
        bool IsCreditTransaction,
        DateTime PurchaseDate,
        string? Notes,
        int? FestivalId
    );

    public record PaymentDto(
        Guid Id,
        Guid CustomerId,
        string CustomerName,
        DateTime PaymentDate,
        decimal AmountPaid,
        string PaymentMode
    );

    public record ProcessScanRequest([Required] string CustomerIdString);

    public record CalculateDiscountApiRequest(
        [Required] Guid CustomerId,
        [Required] int ProductId,
        [Range(1, 10000)] int Quantity,
        int? ApplyDiscountFestivalId
    );

    public record CalculateDiscountApiResponse(
        decimal OriginalAmount,
        decimal DiscountPercentage,
        decimal DiscountAmount,
        decimal FinalAmount,
        string? Message
    );

    public record AddItemApiRequest(
        [Required] Guid CustomerId,
        [Required] int ProductId,
        [Range(1, 10000)] int Quantity,
        bool IsCreditTransaction,
        [StringLength(500)] string? Notes,
        [StringLength(50)] string? PaymentMode,
        int? ApplyDiscountFestivalId
    );

    public record AddPaymentApiRequest(
        [Required] Guid CustomerId,
        [Range(0.01, 10000000.00)] decimal AmountPaid,
        [Required, StringLength(50)] string PaymentMode
    );

    public record ReceiptApiDto(
        string ReceiptType,
        string ShopName,
        string AdminName,
        string AdminEmail,
        DateTime ReceiptDate,
        CustomerDto Customer,
        TransactionDto? Transaction,
        PaymentDto? Payment,
        decimal AmountPaidInThisReceipt,
        decimal CustomerNewBalance
    );

    public record CustomerDetailsApiDto(
        CustomerDto Customer,
        IEnumerable<ProductDto> Products,
        PagedResultDto<TransactionDto> Transactions,
        PagedResultDto<PaymentDto> Payments,
        IEnumerable<FestivalDto> ActiveFestivals,
        IEnumerable<DiscountRuleDto> ActiveDiscountRules
    );

    // --- Dashboard ---
    public record DashboardApiDto(
        DateTime StartDate,
        DateTime EndDate,
        decimal TotalOutstandingCredit,
        int TotalCustomers,
        int TotalProducts,
        decimal TotalSalesInPeriod,
        decimal TotalPaymentsInPeriod,
        IEnumerable<CustomerDto> TopCustomersByCredit,
        IEnumerable<TransactionDto> RecentTransactionsInPeriod,
        IEnumerable<PaymentDto> RecentPaymentsInPeriod,
        IEnumerable<CustomerDto> CustomersWithActivityInPeriod,
        IEnumerable<CustomerDto> AllCustomersWithCredit,
        PagedResultDto<TransactionDto> AllTransactionsPaged,
        PagedResultDto<PaymentDto> AllPaymentsPaged
    );
}
