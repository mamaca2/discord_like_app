using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace DiscordApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddServerVoiceChannels : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropPrimaryKey(
                name: "PK_activeDirectCalls",
                table: "activeDirectCalls");

            migrationBuilder.RenameTable(
                name: "activeDirectCalls",
                newName: "ActiveDirectCalls");

            migrationBuilder.AddPrimaryKey(
                name: "PK_ActiveDirectCalls",
                table: "ActiveDirectCalls",
                column: "Id");

            migrationBuilder.CreateTable(
                name: "ServerVoiceChannels",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ServerId = table.Column<int>(type: "integer", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServerVoiceChannels", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ServerVoiceChannels_ServerInfos_ServerId",
                        column: x => x.ServerId,
                        principalTable: "ServerInfos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ServerVoiceChannels_ServerId",
                table: "ServerVoiceChannels",
                column: "ServerId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ServerVoiceChannels");

            migrationBuilder.DropPrimaryKey(
                name: "PK_ActiveDirectCalls",
                table: "ActiveDirectCalls");

            migrationBuilder.RenameTable(
                name: "ActiveDirectCalls",
                newName: "activeDirectCalls");

            migrationBuilder.AddPrimaryKey(
                name: "PK_activeDirectCalls",
                table: "activeDirectCalls",
                column: "Id");
        }
    }
}
