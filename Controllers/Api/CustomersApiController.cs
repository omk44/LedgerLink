using System;
using System.Collections.Generic;
using System.Linq;
using LedgerLink.Interface;
using LedgerLink.Models;
using LedgerLink.Services;
using LedgerLink.ViewModels.Api;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LedgerLink.Controllers.Api
{
    [ApiController]
    [Authorize]
    [Route("api/customers")]
    public class CustomersApiController : ControllerBase
    {
        private readonly ICustomerRepo _customerRepo;
        private readonly QrCodeService _qrCodeService;
        private readonly ICurrentTenantService _tenant;

        public CustomersApiController(
            ICustomerRepo customerRepo,
            QrCodeService qrCodeService,
            ICurrentTenantService tenant)
        {
            _customerRepo = customerRepo;
            _qrCodeService = qrCodeService;
            _tenant = tenant;
        }

        [HttpGet]
        public ActionResult<IEnumerable<CustomerDto>> GetAll()
        {
            var customers = _customerRepo.GetAllCustomers(_tenant.ShopId)
                .Select(ToDto);
            return Ok(customers);
        }

        [HttpGet("{id:guid}")]
        public ActionResult<CustomerDto> GetById(Guid id)
        {
            var customer = _customerRepo.GetCustomerById(id, _tenant.ShopId);
            if (customer == null)
                return NotFound(new { message = "Customer not found." });

            return Ok(ToDto(customer));
        }

        [HttpGet("{id:guid}/qr")]
        public ActionResult<QrCodeResponse> GetQrCode(Guid id)
        {
            var customer = _customerRepo.GetCustomerById(id, _tenant.ShopId);
            if (customer == null)
                return NotFound(new { message = "Customer not found." });

            var bytes = _qrCodeService.GenerateQrCode(customer.Id);
            return Ok(new QrCodeResponse(
                customer.Id,
                customer.FullName,
                Convert.ToBase64String(bytes)
            ));
        }

        [HttpPost]
        public ActionResult<CustomerDto> Create([FromBody] CreateCustomerRequest request)
        {
            var customer = new Customer
            {
                Id = Guid.NewGuid(),
                ShopId = _tenant.ShopId,
                FullName = request.FullName.Trim(),
                PhoneNumber = request.PhoneNumber.Trim(),
                Email = request.Email.Trim(),
                Address = request.Address?.Trim(),
                CurrentBalance = 0.00m
            };

            _customerRepo.AddCustomer(customer);
            var dto = ToDto(customer);
            return CreatedAtAction(nameof(GetById), new { id = customer.Id }, dto);
        }

        [HttpPut("{id:guid}")]
        public ActionResult<CustomerDto> Update(Guid id, [FromBody] UpdateCustomerRequest request)
        {
            var existing = _customerRepo.GetCustomerById(id, _tenant.ShopId);
            if (existing == null)
                return NotFound(new { message = "Customer not found." });

            var updated = new Customer
            {
                Id = existing.Id,
                ShopId = existing.ShopId,
                FullName = request.FullName.Trim(),
                PhoneNumber = request.PhoneNumber.Trim(),
                Email = request.Email.Trim(),
                Address = request.Address?.Trim(),
                CurrentBalance = existing.CurrentBalance // Never let client overwrite balance
            };

            _customerRepo.UpdateCustomer(updated);
            return Ok(ToDto(updated));
        }

        [HttpDelete("{id:guid}")]
        public IActionResult Delete(Guid id)
        {
            var deleted = _customerRepo.DeleteCustomer(id, _tenant.ShopId);
            if (deleted == null)
                return NotFound(new { message = "Customer not found." });

            return NoContent();
        }

        internal static CustomerDto ToDto(Customer c) =>
            new(c.Id, c.FullName, c.PhoneNumber, c.Email, c.Address, c.CurrentBalance);
    }
}
