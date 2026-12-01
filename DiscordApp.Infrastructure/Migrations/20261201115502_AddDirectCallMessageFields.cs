using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DiscordApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddDirectCallMessageFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "CallDurationSeconds",
                table: "DirectMessages",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CallOutcome",
                table: "DirectMessages",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MessageType",
                table: "DirectMessages",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "activeDirectCalls",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    CallerId = table.Column<string>(type: "text", nullable: false),
                    ReceiverId = table.Column<string>(type: "text", nullable: false),
                    IsVideo = table.Column<bool>(type: "boolean", nullable: false),
                    IsAccepted = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_activeDirectCalls", x => x.Id);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "activeDirectCalls");

            migrationBuilder.DropColumn(
                name: "CallDurationSeconds",
                table: "DirectMessages");

            migrationBuilder.DropColumn(
                name: "CallOutcome",
                table: "DirectMessages");

            migrationBuilder.DropColumn(
                name: "MessageType",
                table: "DirectMessages");
        }
    }
}
