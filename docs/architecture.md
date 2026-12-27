# Architecture & Middleware

## Technology Stack
- **Framework:** ASP.NET Core 8.0 MVC (`net8.0`, `<Nullable>enable</Nullable>`)
- **ORM & DB:** Entity Framework Core + `Npgsql.EntityFrameworkCore.PostgreSQL` (PostgreSQL 16)
- **Frontend:** Razor Views (`.cshtml`), Bootstrap 5, jQuery + Unobtrusive Validation, `X.PagedList.Mvc.Core`, `html5-qrcode`
- **Services:** `BCrypt.Net-Next` (password hashing), `MailKit`/`MimeKit` (SMTP email), `QRCoder` (PNG QR generation)
- **Localization:** `IStringLocalizer<SharedResource>` supporting `en-IN` (default), `hi-IN`, `gu-IN`

## Folder Structure
- `Controllers/` — MVC controllers & request handling
- `Models/` — Domain entities mapped to PostgreSQL tables
- `ViewModels/` — Screen-specific models & JSON request payloads
- `Data/` — `AppDbContext` (Fluent API & `DbSet<T>` definitions)
- `Interface/` — Repository & service contracts (`I*Repo`, `IEmailService`)
- `services/` — Repository & service implementations
- `Filters/` — Centralized authorization & role filters
- `Migrations/` — EF Core schema migrations
- `Views/` & `Resources/` — Razor UI & `.resx` localization files
- `docs/` — Modular project guidelines

## Dependency Injection Lifetimes (`Program.cs`)
- `AppDbContext` and all `*Repo` services: **`AddScoped`** (one per HTTP request; `DbContext` is not thread-safe).
- `QrCodeService` and `IEmailService`: **`AddTransient`** (stateless utilities).

## Middleware Pipeline Order (`Program.cs`)
1. `UseRequestLocalization()` — **must** be before `UseRouting()`.
2. Exception handling (`UseDeveloperExceptionPage` in Dev; `UseExceptionHandler("/Home/Error")` + `UseHsts` in Prod).
3. `UseHttpsRedirection()` — skipped inside Docker (`DOTNET_RUNNING_IN_CONTAINER=true`) because Nginx/ALB handles TLS.
4. `UseStaticFiles()`
5. `UseRouting()`
6. `UseSession()` — **must** be after `UseRouting()` and before `MapControllerRoute()`.
7. `MapHealthChecks("/health")` & `MapControllerRoute(...)`.
