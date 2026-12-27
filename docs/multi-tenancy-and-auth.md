# Multi-Tenancy & Authentication Rules

## Multi-Tenant Isolation
- Strategy: **Shared Database, Shared Schema with `ShopId` Discriminator (`Guid`)**.
- All tenant-owned tables (`Admin`, `Customer`, `Product`, `Transaction`, `Payment`, `Festival`, `DiscountRule`) have a required `ShopId` FK pointing to `Shops.Id`.
- Every controller action MUST obtain `ShopId` from the authenticated **server-side session/claims**, never from a hidden form field, route parameter, or JSON body.
- Every repository read, update, and delete MUST filter by `ShopId`.

## Roles & Account Lifecycle
- **`Owner`:** Created during Shop Registration (`/Shop/Register`). Has full access to all shop operations **and** Team/Admin Management (`/AdminManagement/Team`, `/AdminManagement/AddAdmin`, `/AdminManagement/ToggleStatus`).
- **`Admin`:** Created **only** by a logged-in `Owner` of that shop. Has access to daily shop operations (Dashboard, Customers, QR Scan, Transactions, Payments, Products, Festivals/Discounts) but **cannot** access Team/Admin Management.
- **No Public Admin Registration:** Admins must never self-register outside a shop.

## Global Unique Email Rule
- Login looks up `Admin` by normalized lowercase email (`Email.Trim().ToLowerInvariant()`).
- `Admin.Email` has a **database-level `UNIQUE` index** (`IX_Admins_Email`).
- **One admin credential/email cannot belong to more than one shop.**

## Security Invariants
- Passwords hashed with `BCrypt.Net.BCrypt.HashPassword` and verified with `BCrypt.Verify`.
- 5 failed login attempts trigger a 15-minute lockout (`LockoutEnd`).
- All state-changing POST actions must include `[ValidateAntiForgeryToken]`.
- Session cookie (`LedgerLink.Session`) uses `HttpOnly = true`, `SameSite = Lax`, and `IdleTimeout = 30m`.
