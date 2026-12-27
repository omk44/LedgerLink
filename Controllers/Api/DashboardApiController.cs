using System;
using System.Linq;
using LedgerLink.Interface;
using LedgerLink.ViewModels.Api;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using X.PagedList.Extensions;

namespace LedgerLink.Controllers.Api
{
    [ApiController]
    [Authorize]
    [Route("api/dashboard")]
    public class DashboardApiController : ControllerBase
    {
        private readonly ICustomerRepo _customerRepo;
        private readonly IProductRepo _productRepo;
        private readonly ITransactionRepo _transactionRepo;
        private readonly IPaymentRepo _paymentRepo;
        private readonly ICurrentTenantService _tenant;

        public DashboardApiController(
            ICustomerRepo customerRepo,
            IProductRepo productRepo,
            ITransactionRepo transactionRepo,
            IPaymentRepo paymentRepo,
            ICurrentTenantService tenant)
        {
            _customerRepo = customerRepo;
            _productRepo = productRepo;
            _transactionRepo = transactionRepo;
            _paymentRepo = paymentRepo;
            _tenant = tenant;
        }

        [HttpGet]
        public ActionResult<DashboardApiDto> GetDashboard(
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate,
            [FromQuery] int transactionPage = 1,
            [FromQuery] int paymentPage = 1)
        {
            if (startDate.HasValue && endDate.HasValue && endDate.Value.Date < startDate.Value.Date)
            {
                return BadRequest(new
                {
                    message = $"Invalid date range! End date ({endDate.Value:MMM dd, yyyy}) cannot be earlier than start date ({startDate.Value:MMM dd, yyyy})."
                });
            }

            var periodStartDate = startDate?.Date ?? DateTime.UtcNow.Date.AddDays(-30);
            var periodEndDate = (endDate?.Date ?? DateTime.UtcNow.Date).AddDays(1).AddTicks(-1);

            var shopId = _tenant.ShopId;
            var allCustomers = _customerRepo.GetAllCustomers(shopId).ToList();
            var allProducts = _productRepo.GetAllProducts(shopId).ToList();
            var allTransactions = _transactionRepo.GetAllTransactions(shopId).ToList();
            var allPayments = _paymentRepo.GetAllPayments(shopId).ToList();

            var customerLookup = allCustomers.ToDictionary(c => c.Id, c => c.FullName);

            var transactionsInPeriod = allTransactions
                .Where(t => t.PurchaseDate >= periodStartDate && t.PurchaseDate <= periodEndDate)
                .ToList();

            var paymentsInPeriod = allPayments
                .Where(p => p.PaymentDate >= periodStartDate && p.PaymentDate <= periodEndDate)
                .ToList();

            var customerIdsWithActivity = transactionsInPeriod.Select(t => t.CustomerId)
                .Concat(paymentsInPeriod.Select(p => p.CustomerId))
                .ToHashSet();

            var allTransactionsPaged = allTransactions
                .OrderByDescending(t => t.PurchaseDate)
                .ToPagedList(transactionPage, 10);

            var allPaymentsPaged = allPayments
                .OrderByDescending(p => p.PaymentDate)
                .ToPagedList(paymentPage, 10);

            return Ok(new DashboardApiDto(
                StartDate: periodStartDate,
                EndDate: periodEndDate,
                TotalOutstandingCredit: allCustomers.Sum(c => c.CurrentBalance),
                TotalCustomers: allCustomers.Count,
                TotalProducts: allProducts.Count,
                TotalSalesInPeriod: transactionsInPeriod.Sum(t => t.TotalAmount),
                TotalPaymentsInPeriod: paymentsInPeriod.Sum(p => p.AmountPaid),
                TopCustomersByCredit: allCustomers
                    .OrderByDescending(c => c.CurrentBalance)
                    .Take(5)
                    .Select(CustomersApiController.ToDto),
                RecentTransactionsInPeriod: transactionsInPeriod
                    .OrderByDescending(t => t.PurchaseDate)
                    .Take(10)
                    .Select(TransactionsApiController.ToTransactionDto),
                RecentPaymentsInPeriod: paymentsInPeriod
                    .OrderByDescending(p => p.PaymentDate)
                    .Take(10)
                    .Select(p => TransactionsApiController.ToPaymentDto(
                        p,
                        customerLookup.TryGetValue(p.CustomerId, out var name) ? name : "Customer")),
                CustomersWithActivityInPeriod: allCustomers
                    .Where(c => customerIdsWithActivity.Contains(c.Id))
                    .OrderBy(c => c.FullName)
                    .Select(CustomersApiController.ToDto),
                AllCustomersWithCredit: allCustomers
                    .OrderByDescending(c => c.CurrentBalance)
                    .Select(CustomersApiController.ToDto),
                AllTransactionsPaged: new PagedResultDto<TransactionDto>(
                    allTransactionsPaged.Select(TransactionsApiController.ToTransactionDto),
                    allTransactionsPaged.PageNumber,
                    allTransactionsPaged.PageSize,
                    allTransactionsPaged.TotalItemCount,
                    allTransactionsPaged.PageCount),
                AllPaymentsPaged: new PagedResultDto<PaymentDto>(
                    allPaymentsPaged.Select(p => TransactionsApiController.ToPaymentDto(
                        p,
                        customerLookup.TryGetValue(p.CustomerId, out var name) ? name : "Customer")),
                    allPaymentsPaged.PageNumber,
                    allPaymentsPaged.PageSize,
                    allPaymentsPaged.TotalItemCount,
                    allPaymentsPaged.PageCount)
            ));
        }
    }
}
