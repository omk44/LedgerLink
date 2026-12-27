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
    [Route("api/products")]
    public class ProductsApiController : ControllerBase
    {
        private readonly IProductRepo _productRepo;
        private readonly ICurrentTenantService _tenant;

        public ProductsApiController(IProductRepo productRepo, ICurrentTenantService tenant)
        {
            _productRepo = productRepo;
            _tenant = tenant;
        }

        [HttpGet]
        public ActionResult<IEnumerable<ProductDto>> GetAll()
        {
            var products = _productRepo.GetAllProducts(_tenant.ShopId)
                .Select(ToDto);
            return Ok(products);
        }

        [HttpGet("{id:int}")]
        public ActionResult<ProductDto> GetById(int id)
        {
            var product = _productRepo.GetProductById(id, _tenant.ShopId);
            if (product == null)
                return NotFound(new { message = "Product not found." });

            return Ok(ToDto(product));
        }

        [HttpPost]
        public ActionResult<ProductDto> Create([FromBody] CreateProductRequest request)
        {
            var product = new Product
            {
                ShopId = _tenant.ShopId,
                Name = request.Name.Trim(),
                Price = request.Price,
                Description = request.Description?.Trim(),
                QuantityValue = request.QuantityValue,
                QuantityUnit = request.QuantityUnit.Trim()
            };

            _productRepo.AddProduct(product);
            var dto = ToDto(product);
            return CreatedAtAction(nameof(GetById), new { id = product.Id }, dto);
        }

        [HttpPut("{id:int}")]
        public ActionResult<ProductDto> Update(int id, [FromBody] UpdateProductRequest request)
        {
            var existing = _productRepo.GetProductById(id, _tenant.ShopId);
            if (existing == null)
                return NotFound(new { message = "Product not found." });

            var updated = new Product
            {
                Id = existing.Id,
                ShopId = existing.ShopId,
                Name = request.Name.Trim(),
                Price = request.Price,
                Description = request.Description?.Trim(),
                QuantityValue = request.QuantityValue,
                QuantityUnit = request.QuantityUnit.Trim()
            };

            _productRepo.UpdateProduct(updated);
            return Ok(ToDto(updated));
        }

        [HttpDelete("{id:int}")]
        public IActionResult Delete(int id)
        {
            var deleted = _productRepo.DeleteProduct(id, _tenant.ShopId);
            if (deleted == null)
                return NotFound(new { message = "Product not found." });

            return NoContent();
        }

        internal static ProductDto ToDto(Product p) =>
            new(p.Id, p.Name, p.Price, p.Description, p.QuantityValue, p.QuantityUnit);
    }
}
