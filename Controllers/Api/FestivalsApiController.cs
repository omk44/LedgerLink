using System;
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
    [Route("api/festivals")]
    public class FestivalsApiController : ControllerBase
    {
        private readonly IFestivalRepo _festivalRepo;
        private readonly ICurrentTenantService _tenant;

        public FestivalsApiController(IFestivalRepo festivalRepo, ICurrentTenantService tenant)
        {
            _festivalRepo = festivalRepo;
            _tenant = tenant;
        }

        [HttpGet]
        public ActionResult<IEnumerable<FestivalDto>> GetAll()
        {
            var festivals = _festivalRepo.GetAllFestivals(_tenant.ShopId)
                .Select(ToDto);
            return Ok(festivals);
        }

        [HttpGet("{id:int}")]
        public ActionResult<FestivalDto> GetById(int id)
        {
            var festival = _festivalRepo.GetFestivalById(id, _tenant.ShopId);
            if (festival == null)
                return NotFound(new { message = "Festival not found." });

            return Ok(ToDto(festival));
        }

        [HttpPost]
        public ActionResult<FestivalDto> Create([FromBody] CreateFestivalRequest request)
        {
            if (request.StartDate.Date < DateTime.UtcNow.Date)
                return BadRequest(new { message = "Festival start date cannot be in the past." });

            if (request.EndDate.Date < request.StartDate.Date)
                return BadRequest(new { message = "Festival end date must be after the start date." });

            var festival = new Festival
            {
                ShopId = _tenant.ShopId,
                Name = request.Name.Trim(),
                StartDate = DateTime.SpecifyKind(request.StartDate, DateTimeKind.Utc),
                EndDate = DateTime.SpecifyKind(request.EndDate, DateTimeKind.Utc),
                Description = request.Description?.Trim(),
                IsActive = request.IsActive
            };

            _festivalRepo.AddFestival(festival);
            return CreatedAtAction(nameof(GetById), new { id = festival.Id }, ToDto(festival));
        }

        [HttpPut("{id:int}")]
        public ActionResult<FestivalDto> Update(int id, [FromBody] UpdateFestivalRequest request)
        {
            var existing = _festivalRepo.GetFestivalById(id, _tenant.ShopId);
            if (existing == null)
                return NotFound(new { message = "Festival not found." });

            if (existing.StartDate.Date > DateTime.UtcNow.Date && request.StartDate.Date < DateTime.UtcNow.Date)
                return BadRequest(new { message = "Cannot change festival start date to a past date." });

            if (request.EndDate.Date < request.StartDate.Date)
                return BadRequest(new { message = "Festival end date must be after the start date." });

            if (existing.StartDate.Date <= DateTime.UtcNow.Date && request.StartDate.Date != existing.StartDate.Date)
                return BadRequest(new { message = "Cannot modify start date of an active or completed festival." });

            var updated = new Festival
            {
                Id = existing.Id,
                ShopId = existing.ShopId,
                Name = request.Name.Trim(),
                StartDate = DateTime.SpecifyKind(request.StartDate, DateTimeKind.Utc),
                EndDate = DateTime.SpecifyKind(request.EndDate, DateTimeKind.Utc),
                Description = request.Description?.Trim(),
                IsActive = request.IsActive
            };

            _festivalRepo.UpdateFestival(updated);
            return Ok(ToDto(updated));
        }

        [HttpDelete("{id:int}")]
        public IActionResult Delete(int id)
        {
            var deleted = _festivalRepo.DeleteFestival(id, _tenant.ShopId);
            if (deleted == null)
                return NotFound(new { message = "Festival not found." });

            return NoContent();
        }

        internal static FestivalDto ToDto(Festival f) =>
            new(f.Id, f.Name, f.StartDate, f.EndDate, f.Description, f.IsActive);
    }
}
