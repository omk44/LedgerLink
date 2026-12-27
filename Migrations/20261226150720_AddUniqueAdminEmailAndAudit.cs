using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LedgerLink.Migrations
{
    /// <inheritdoc />
    public partial class AddUniqueAdminEmailAndAudit : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "CreatedByAdminId",
                table: "Admins",
                type: "uuid",
                nullable: true);

            migrationBuilder.Sql("UPDATE \"Admins\" SET \"Email\" = LOWER(TRIM(\"Email\"));");

            migrationBuilder.CreateIndex(
                name: "IX_Admins_Email",
                table: "Admins",
                column: "Email",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Admins_Email",
                table: "Admins");

            migrationBuilder.DropColumn(
                name: "CreatedByAdminId",
                table: "Admins");
        }
    }
}
