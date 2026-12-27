# Deployment & Security Checklist

## Docker (`Dockerfile` & `docker/docker-compose.yml`)
- Multi-stage build: `mcr.microsoft.com/dotnet/sdk:8.0` (build/publish) → `mcr.microsoft.com/dotnet/aspnet:8.0` (runtime on port `8080`).
- Runtime image has no .NET SDK; apply EF Core migrations from CI/CD or a machine with `dotnet-ef` before/after deploy.
- Health check endpoint: `/health` (`app.MapHealthChecks("/health")`).

## AWS (Elastic Beanstalk + RDS PostgreSQL)
- **RDS Isolation:** In production, keep RDS in private VPC subnets (`Publicly Accessible = No`) and allow port `5432` **only** from the Elastic Beanstalk EC2 Security Group (never `0.0.0.0/0`).
- **TLS/HTTPS:** Enable HTTPS via ALB/CloudFront with an ACM certificate (required for browser webcam QR scanning in `Scan.cshtml` on mobile devices).
- **Environment Variables:** Supply `ConnectionStrings__DefaultConnection` and `EmailSettings__*` via EB/App Runner environment configuration or AWS Secrets Manager—never commit real credentials.
