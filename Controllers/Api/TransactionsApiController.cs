using System;
using System.Globalization;
using System.Linq;
using System.Threading.Tasks;
using LedgerLink.Interface;
using LedgerLink.Models;
using LedgerLink.ViewModels.Api;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using X.PagedList.Extensions;

namespace LedgerLink.Controllers.Api
{
    [ApiController]
    [Authorize]
    [Route("api/transactions")]
    public class TransactionsApiController : ControllerBase
    {
        private readonly ICustomerRepo _customerRepo;
        private readonly IProductRepo _productRepo;
        private readonly ITransactionRepo _transactionRepo;
        private readonly IPaymentRepo _paymentRepo;
        private readonly IEmailService _emailService;
        private readonly IFestivalRepo _festivalRepo;
        private readonly IDiscountRuleRepo _discountRuleRepo;
        private readonly IShopRepo _shopRepo;
        private readonly IAdminRepo _adminRepo;
        private readonly ICurrentTenantService _tenant;

        public TransactionsApiController(
            ICustomerRepo customerRepo,
            IProductRepo productRepo,
            ITransactionRepo transactionRepo,
            IPaymentRepo paymentRepo,
            IEmailService emailService,
            IFestivalRepo festivalRepo,
            IDiscountRuleRepo discountRuleRepo,
            IShopRepo shopRepo,
            IAdminRepo adminRepo,
            ICurrentTenantService tenant)
        {
            _customerRepo = customerRepo;
            _productRepo = productRepo;
            _transactionRepo = transactionRepo;
            _paymentRepo = paymentRepo;
            _emailService = emailService;
            _festivalRepo = festivalRepo;
            _discountRuleRepo = discountRuleRepo;
            _shopRepo = shopRepo;
            _adminRepo = adminRepo;
            _tenant = tenant;
        }

        [HttpPost("scan")]
        public IActionResult ProcessScan([FromBody] ProcessScanRequest request)
        {
            if (!Guid.TryParse(request.CustomerIdString.Trim(), out var scannedCustomerId))
                return BadRequest(new { message = "Invalid customer ID format received." });

            var customer = _customerRepo.GetCustomerById(scannedCustomerId, _tenant.ShopId);
            if (customer == null)
                return NotFound(new { message = "Customer not found for the scanned ID." });

            return Ok(new { customerId = customer.Id, customer = CustomersApiController.ToDto(customer) });
        }

        [HttpGet("customer/{customerId:guid}")]
        public ActionResult<CustomerDetailsApiDto> GetCustomerDetails(
            Guid customerId,
            [FromQuery] int transactionPage = 1,
            [FromQuery] int paymentPage = 1)
        {
            var shopId = _tenant.ShopId;
            var customer = _customerRepo.GetCustomerById(customerId, shopId);
            if (customer == null)
                return NotFound(new { message = "Customer not found." });

            var products = _productRepo.GetAllProducts(shopId)
                .Select(ProductsApiController.ToDto)
                .ToList();

            var activeFestivals = _festivalRepo.GetAllFestivals(shopId)
                .Where(f => f.IsActive && f.StartDate.Date <= DateTime.UtcNow.Date && f.EndDate.Date >= DateTime.UtcNow.Date)
                .ToList();

            var activeFestivalIds = activeFestivals.Select(f => f.Id).ToHashSet();
            var activeRules = _discountRuleRepo.GetAllDiscountRules(shopId)
                .Where(r => activeFestivalIds.Contains(r.FestivalId))
                .Select(DiscountRulesApiController.ToDto)
                .ToList();

            var pagedTx = _transactionRepo.GetAllTransactions(shopId)
                .Where(t => t.CustomerId == customerId)
                .OrderByDescending(t => t.PurchaseDate)
                .ToPagedList(transactionPage, 10);

            var pagedPay = _paymentRepo.GetAllPayments(shopId)
                .Where(p => p.CustomerId == customerId)
                .OrderByDescending(p => p.PaymentDate)
                .ToPagedList(paymentPage, 10);

            return Ok(new CustomerDetailsApiDto(
                CustomersApiController.ToDto(customer),
                products,
                new PagedResultDto<TransactionDto>(
                    pagedTx.Select(ToTransactionDto),
                    pagedTx.PageNumber,
                    pagedTx.PageSize,
                    pagedTx.TotalItemCount,
                    pagedTx.PageCount
                ),
                new PagedResultDto<PaymentDto>(
                    pagedPay.Select(p => ToPaymentDto(p, customer.FullName)),
                    pagedPay.PageNumber,
                    pagedPay.PageSize,
                    pagedPay.TotalItemCount,
                    pagedPay.PageCount
                ),
                activeFestivals.Select(FestivalsApiController.ToDto),
                activeRules
            ));
        }

        [HttpPost("calculate-discount")]
        public ActionResult<CalculateDiscountApiResponse> CalculateDiscount([FromBody] CalculateDiscountApiRequest request)
        {
            var shopId = _tenant.ShopId;
            var product = _productRepo.GetProductById(request.ProductId, shopId);
            if (product == null)
                return NotFound(new { message = "Product not found." });

            var customer = _customerRepo.GetCustomerById(request.CustomerId, shopId);
            if (customer == null)
                return NotFound(new { message = "Customer not found." });

            decimal originalAmount = product.Price * request.Quantity;
            var (discountPct, discountAmt, finalAmt, _, message) =
                EvaluateDiscount(shopId, customer, originalAmount, request.ApplyDiscountFestivalId);

            return Ok(new CalculateDiscountApiResponse(originalAmount, discountPct, discountAmt, finalAmt, message));
        }

        [HttpPost("add-item")]
        public async Task<ActionResult<ReceiptApiDto>> AddItem([FromBody] AddItemApiRequest request)
        {
            var shopId = _tenant.ShopId;
            var customer = _customerRepo.GetCustomerById(request.CustomerId, shopId);
            var product = _productRepo.GetProductById(request.ProductId, shopId);

            if (customer == null || product == null)
                return NotFound(new { message = "Customer or Product not found." });

            if (!request.IsCreditTransaction && string.IsNullOrWhiteSpace(request.PaymentMode))
                return BadRequest(new { message = "Payment mode is required for paid transactions." });

            decimal totalAmount = product.Price * request.Quantity;
            var (discountPct, discountAmt, finalAmount, festivalId, _) =
                EvaluateDiscount(shopId, customer, totalAmount, request.ApplyDiscountFestivalId);

            var newTransaction = new Transaction
            {
                ShopId = shopId,
                CustomerId = customer.Id,
                ProductId = product.Id,
                Quantity = request.Quantity,
                UnitPrice = product.Price,
                TotalAmount = totalAmount,
                FinalAmount = finalAmount,
                IsCreditTransaction = request.IsCreditTransaction,
                PurchaseDate = DateTime.UtcNow,
                Notes = request.Notes?.Trim(),
                QuantityUnit = product.QuantityUnit,
                FestivalId = festivalId,
                DiscountPercentage = discountPct,
                DiscountAmount = discountAmt
            };

            _transactionRepo.AddTransaction(newTransaction);

            if (request.IsCreditTransaction)
            {
                customer.CurrentBalance += finalAmount;
                _customerRepo.UpdateCustomer(customer);
            }
            else
            {
                _paymentRepo.AddPayment(new Payment
                {
                    Id = Guid.NewGuid(),
                    ShopId = shopId,
                    CustomerId = customer.Id,
                    AmountPaid = finalAmount,
                    PaymentMode = request.PaymentMode!.Trim(),
                    PaymentDate = DateTime.UtcNow
                });
            }

            newTransaction.Customer = customer;
            newTransaction.Product = product;

            return Ok(await BuildReceiptAsync("Sale", customer, newTransaction, null, totalAmount));
        }

        [HttpPost("add-payment")]
        public async Task<ActionResult<ReceiptApiDto>> AddPayment([FromBody] AddPaymentApiRequest request)
        {
            var shopId = _tenant.ShopId;
            var customer = _customerRepo.GetCustomerById(request.CustomerId, shopId);
            if (customer == null)
                return NotFound(new { message = "Customer not found." });

            var newPayment = new Payment
            {
                Id = Guid.NewGuid(),
                ShopId = shopId,
                CustomerId = customer.Id,
                AmountPaid = request.AmountPaid,
                PaymentMode = request.PaymentMode.Trim(),
                PaymentDate = DateTime.UtcNow
            };

            _paymentRepo.AddPayment(newPayment);
            customer.CurrentBalance -= request.AmountPaid;
            _customerRepo.UpdateCustomer(customer);

            return Ok(await BuildReceiptAsync("Payment", customer, null, newPayment, newPayment.AmountPaid));
        }

        [HttpGet("receipt")]
        public async Task<ActionResult<ReceiptApiDto>> GetReceipt(
            [FromQuery] int? transactionId,
            [FromQuery] Guid? paymentId,
            [FromQuery] bool isTransaction)
        {
            var shopId = _tenant.ShopId;
            if (isTransaction && transactionId.HasValue)
            {
                var tx = _transactionRepo.GetTransactionById(transactionId.Value, shopId);
                if (tx == null)
                    return NotFound(new { message = "Transaction receipt not found." });

                var customer = _customerRepo.GetCustomerById(tx.CustomerId, shopId);
                if (customer == null)
                    return NotFound(new { message = "Customer not found." });

                return Ok(await BuildReceiptAsync("Sale", customer, tx, null, tx.TotalAmount));
            }

            if (!isTransaction && paymentId.HasValue)
            {
                var payment = _paymentRepo.GetPaymentById(paymentId.Value, shopId);
                if (payment == null)
                    return NotFound(new { message = "Payment receipt not found." });

                var customer = _customerRepo.GetCustomerById(payment.CustomerId, shopId);
                if (customer == null)
                    return NotFound(new { message = "Customer not found." });

                return Ok(await BuildReceiptAsync("Payment", customer, null, payment, payment.AmountPaid));
            }

            return BadRequest(new { message = "Invalid receipt request." });
        }

        [HttpPost("customer/{customerId:guid}/send-reminder")]
        public async Task<IActionResult> SendReminder(Guid customerId)
        {
            var shopId = _tenant.ShopId;
            var customer = _customerRepo.GetCustomerById(customerId, shopId);
            if (customer == null)
                return NotFound(new { message = "Customer not found." });

            if (string.IsNullOrWhiteSpace(customer.Email))
                return BadRequest(new { message = "Customer does not have an email address on file." });

            var shop = await _shopRepo.GetByIdAsync(shopId);
            var admin = await _adminRepo.GetByIdAndShopAsync(_tenant.UserId, shopId);

            var shopName = shop?.ShopName ?? "Our Shop";
            var adminName = admin?.FullName ?? "Admin";
            var adminEmail = admin?.Email ?? "";

            var indiaCulture = new CultureInfo("en-IN");
            var formattedBalance = customer.CurrentBalance.ToString("C", indiaCulture);

            var subject = $"Payment Reminder from {shopName}";
            var messageBody = $"Dear {customer.FullName},\n\n" +
                $"This is a friendly reminder that your outstanding balance at {shopName} is {formattedBalance}.\n\n" +
                $"Please settle your dues at your earliest convenience.\n\n" +
                $"Thank you,\n{adminName}\n{shopName}\nContact: {adminEmail}";

            var emailSent = await _emailService.SendEmailAsync(customer.Email, subject, messageBody);
            if (!emailSent)
                return StatusCode(502, new { message = "Failed to send payment reminder email." });

            return Ok(new { message = "Payment reminder email sent successfully." });
        }

        private (decimal DiscountPercentage, decimal DiscountAmount, decimal FinalAmount, int? FestivalId, string? Message)
            EvaluateDiscount(Guid shopId, Customer customer, decimal originalAmount, int? applyDiscountFestivalId)
        {
            if (!applyDiscountFestivalId.HasValue)
                return (0m, 0m, originalAmount, null, "No festival selected.");

            var festival = _festivalRepo.GetFestivalById(applyDiscountFestivalId.Value, shopId);
            if (festival == null || !festival.IsActive ||
                festival.StartDate.Date > DateTime.UtcNow.Date ||
                festival.EndDate.Date < DateTime.UtcNow.Date)
            {
                return (0m, 0m, originalAmount, null, "Selected festival is not active.");
            }

            var matchingRule = _discountRuleRepo.GetAllDiscountRules(shopId)
                .Where(r => r.FestivalId == festival.Id)
                .FirstOrDefault(r =>
                    customer.CurrentBalance >= r.MinCustomerCreditBalance &&
                    customer.CurrentBalance <= r.MaxCustomerCreditBalance &&
                    originalAmount >= r.MinPurchaseAmount);

            if (matchingRule == null)
                return (0m, 0m, originalAmount, null, "No matching discount rule found for this customer.");

            var pct = matchingRule.DiscountPercentage;
            var amt = originalAmount * (pct / 100m);
            var finalAmt = originalAmount - amt;
            return (pct, amt, finalAmt, festival.Id, $"Festival offer applied! {pct}% discount on this item.");
        }

        private async Task<ReceiptApiDto> BuildReceiptAsync(
            string receiptType,
            Customer customer,
            Transaction? transaction,
            Payment? payment,
            decimal amountPaidInReceipt)
        {
            var shop = await _shopRepo.GetByIdAsync(_tenant.ShopId);
            var admin = await _adminRepo.GetByIdAndShopAsync(_tenant.UserId, _tenant.ShopId);

            return new ReceiptApiDto(
                receiptType,
                shop?.ShopName ?? "Shop",
                admin?.FullName ?? "Admin",
                admin?.Email ?? "",
                DateTime.UtcNow,
                CustomersApiController.ToDto(customer),
                transaction != null ? ToTransactionDto(transaction) : null,
                payment != null ? ToPaymentDto(payment, customer.FullName) : null,
                amountPaidInReceipt,
                customer.CurrentBalance
            );
        }

        internal static TransactionDto ToTransactionDto(Transaction t) =>
            new(
                t.Id,
                t.CustomerId,
                t.Customer?.FullName ?? "Customer",
                t.ProductId,
                t.Product?.Name,
                t.Quantity,
                t.QuantityUnit,
                t.UnitPrice,
                t.TotalAmount,
                t.DiscountPercentage,
                t.DiscountAmount,
                t.FinalAmount,
                t.IsCreditTransaction,
                t.PurchaseDate,
                t.Notes,
                t.FestivalId
            );

        internal static PaymentDto ToPaymentDto(Payment p, string? customerName = null) =>
            new(
                p.Id,
                p.CustomerId,
                customerName ?? p.Customer?.FullName ?? "Customer",
                p.PaymentDate,
                p.AmountPaid,
                p.PaymentMode
            );
    }
}
