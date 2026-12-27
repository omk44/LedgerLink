# Database & Models Guidelines

## Entities (`Models/`)
- `Shop` (`Guid` PK) — Tenant root
- `Admin` (`Guid` PK, `ShopId` FK) — Shop Owners & Staff Admins
- `Customer` (`Guid` PK, `ShopId` FK) — `Id` is also encoded into customer QR codes
- `Product` (`int` PK, `ShopId` FK)
- `Festival` (`int` PK, `ShopId` FK)
- `DiscountRule` (`int` PK, `ShopId` FK, `FestivalId` FK)
- `Transaction` (`int` PK, `ShopId` FK, `CustomerId` FK, `ProductId?` FK, `FestivalId?` FK)
- `Payment` (`Guid` PK, `ShopId` FK, `CustomerId` FK)

## Referential Integrity (`AppDbContext.OnModelCreating`)
- `Shop -> All tenant tables`: `DeleteBehavior.Cascade`
- `Customer -> Transaction / Payment`: `DeleteBehavior.Cascade`
- `Festival -> DiscountRule`: `DeleteBehavior.Cascade`
- `Product -> Transaction` (`ProductId?`): `DeleteBehavior.SetNull` (preserves past receipts)
- `Festival -> Transaction` (`FestivalId?`): `DeleteBehavior.SetNull` (preserves past discounted sales)

## Precision & Query Rules
- Monetary columns use `numeric(18, 2)` and percentages use `numeric(5, 2)` — never `float`/`double`.
- Always use `.Include(...)` when loading `Transaction` navigation properties (`Customer`, `Product`) to prevent N+1 queries.
- `Transaction` stores `UnitPrice`, `TotalAmount`, `DiscountPercentage`, `DiscountAmount`, `FinalAmount`, and `QuantityUnit` as a historical snapshot.

## Migrations
- Do not edit old applied migration files. Always add a new migration via `dotnet ef migrations add <Name>` after model/`AppDbContext` changes.
