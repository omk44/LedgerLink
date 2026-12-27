# LedgerLink — Agent & Development Guardrails

> **Purpose:** Keep every AI agent and contributor aligned with LedgerLink's architecture, multi-tenant isolation rules, and version stability.

## Mandatory Permission Rules (STOP & ASK FIRST)

1. **Do NOT change unrelated business logic or workflows:**
   - Never alter existing working flows (QR scanning, discount calculation, ledger balance math, SMTP reminders, localization, or receipt generation) unless explicitly asked.
   - If a task requires changing an existing workflow or adding/removing a feature outside the current request, **ask for the user's permission first**.
2. **Do NOT upgrade or change versions without permission:**
   - Never change `<TargetFramework>net8.0</TargetFramework>`, NuGet package versions in `LedgerLink.csproj`, Docker base images (`sdk:8.0`, `aspnet:8.0`, `postgres:16-alpine`), or runtime versions without explicit user approval.
3. **Do NOT alter database schemas destructively without permission:**
   - Never drop columns/tables, reset migrations, or change `OnDelete` behaviors without explaining the impact and getting user approval.
4. **Do NOT commit or expose secrets:**
   - Never write real SMTP passwords, DB passwords, or API keys into code, `appsettings.json`, or docs. Use environment variables or user secrets.
5. **Preserve existing documentation & comments:**
   - Keep existing docstrings and comments unrelated to your change intact.

## Engineering Standards for This Repo

- **Multi-Tenancy First:** Every tenant query, create, update, and delete MUST be scoped by `ShopId` taken from the **server-side session/claims**—never from client form/query/body inputs.
- **Server-Side Pricing & Balances:** Never trust prices, discounts, or balances sent from the browser; always recalculate from PostgreSQL on the server.
- **Verify Before Reporting:** Run `dotnet build` (and `dotnet ef` when schema changes) after edits and report only observed results.

## Modular Documentation (`docs/`)

Keep details organized in `docs/` (parallel to `Models/`) instead of bloating this file:

- [Architecture & Middleware](docs/architecture.md) — Stack, folder layout, DI lifetimes, and `Program.cs` pipeline order.
- [Multi-Tenancy & Auth](docs/multi-tenancy-and-auth.md) — `Owner` vs `Admin` roles, global unique email rule, session/CSRF rules, and tenant isolation.
- [Database & Models](docs/database-and-models.md) — Entities, `AppDbContext` Fluent API, `Cascade` vs `SetNull`, and EF Core migrations.
- [Deployment & Security](docs/deployment-and-security.md) — Docker, AWS Elastic Beanstalk + RDS, health checks, and security checklist.
