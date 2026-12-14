using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DiscordApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddUniqueFriendRequestUserPair : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                CREATE UNIQUE INDEX "IX_FriendRequests_UserPair"
                ON "FriendRequests" (
                    LEAST("SenderId", "ReceiverId"),
                    GREATEST("SenderId", "ReceiverId")
                );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""DROP INDEX "IX_FriendRequests_UserPair";""");
        }
    }
}
