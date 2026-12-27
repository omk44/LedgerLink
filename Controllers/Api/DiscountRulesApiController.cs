using System.Collections.Generic;
using System.Linq;
using LedgerLink.Interface;
using LedgerLink.Models;
using LedgerLink.ViewModels.Api;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LedgerLink.Controllers.Api
{
    [ApiController]
    [Authorize]
    [Route("api/discount-rules")]
    public class DiscountRulesApiController : ControllerBase
    {
        private readonly IDiscountRuleRepo _discountRuleRepo;
        private readonly IFestivalRepo _festivalRepo;
        private readonly ICurrentTenantService _tenant;

        public DiscountRulesApiController(
            IDiscountRuleRepo discountRuleRepo,
            IFestivalRepo festivalRepo,
            ICurrentTenantService tenant)
        {
            _discountRuleRepo = discountRuleRepo;
            _festivalRepo = festivalRepo;
            _tenant = tenant;
        }

        [HttpGet]
        public ActionResult<IEnumerable<DiscountRuleDto>> GetAll([FromQuery] int? festivalId)
        {
            var rules = _discountRuleRepo.GetAllDiscountRules(_tenant.ShopId);
            if (festivalId.HasValue)
            {
                rules = rules.Where(r => r.FestivalId == festivalId.Value);
            }

            return Ok(rules.OrderBy(r => r.MinCustomerCreditBalance).Select(ToDto));
        }

        [HttpGet("{id:int}")]
        public ActionResult<DiscountRuleDto> GetById(int id)
        {
            var rule = _discountRuleRepo.GetDiscountRuleById(id, _tenant.ShopId);
            if (rule == null)
                return NotFound(new { message = "Discount rule not found." });

            return Ok(ToDto(rule));
        }

        [HttpPost]
        public ActionResult<DiscountRuleDto> Create([FromBody] CreateDiscountRuleRequest request)
        {
            var festival = _festivalRepo.GetFestivalById(request.FestivalId, _tenant.ShopId);
            if (festival == null)
                return NotFound(new { message = "Festival not found in your shop." });

            var rule = new DiscountRule
            {
                ShopId = _tenant.ShopId,
                FestivalId = request.FestivalId,
                DiscountPercentage = request.DiscountPercentage,
                MinCustomerCreditBalance = request.MinCustomerCreditBalance,
                MaxCustomerCreditBalance = request.MaxCustomerCreditBalance,
                MinPurchaseAmount = request.MinPurchaseAmount,
                Description = request.Description?.Trim()
            };

            _discountRuleRepo.AddDiscountRule(rule);
            return CreatedAtAction(nameof(GetById), new { id = rule.Id }, ToDto(rule));
        }

        [HttpPut("{id:int}")]
        public ActionResult<DiscountRuleDto> Update(int id, [FromBody] UpdateDiscountRuleRequest request)
        {
            var existing = _discountRuleRepo.GetDiscountRuleById(id, _tenant.ShopId);
            if (existing == null)
                return NotFound(new { message = "Discount rule not found." });

            var festival = _festivalRepo.GetFestivalById(request.FestivalId, _tenant.ShopId);
            if (festival == null)
                return NotFound(new { message = "Festival not found in your shop." });

            var updated = new DiscountRule
            {
                Id = existing.Id,
                ShopId = existing.ShopId,
                FestivalId = request.FestivalId,
                DiscountPercentage = request.DiscountPercentage,
                MinCustomerCreditBalance = request.MinCustomerCreditBalance,
                MaxCustomerCreditBalance = request.MaxCustomerCreditBalance,
                MinPurchaseAmount = request.MinPurchaseAmount,
                Description = request.Description?.Trim()
            };

            _discountRuleRepo.UpdateDiscountRule(updated);
            return Ok(ToDto(updated));
        }

        [HttpDelete("{id:int}")]
        public IActionResult Delete(int id)
        {
            var deleted = _discountRuleRepo.DeleteDiscountRule(id, _tenant.ShopId);
            if (deleted == null)
                return NotFound(new { message = "Discount rule not found." });

            return NoContent();
        }

        internal static DiscountRuleDto ToDto(DiscountRule r) =>
            new(
                r.Id,
                r.FestivalId,
                r.DiscountPercentage,
                r.MinCustomerCreditBalance,
                r.MaxCustomerCreditBalance,
                r.MinPurchaseAmount,
                r.Description
            );
    }
}
