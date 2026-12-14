global using DiscordApp.Application.Results;
global using DiscordApp.Application.Services;
global using DiscordApp.Application.Services.AuthenticationServices;
global using DiscordApp.Application.Services.CallingServices;
global using DiscordApp.Application.Services.ChatServices;
global using DiscordApp.Application.Services.UserSearchServices;
global using DiscordApp.Domain.Enums;
global using DiscordApp.Domain.Models;
global using DiscordApp.Infrastructure.DB;
global using Microsoft.AspNetCore.Identity;
global using Microsoft.EntityFrameworkCore;
global using Microsoft.Extensions.DependencyInjection;

namespace DiscordApp.Tests;

public abstract class ServiceTests
{
    protected ServiceProvider services = null!;
    protected AppDbContext db => services.GetRequiredService<AppDbContext>();
    protected UserManager<User> Users => services.GetRequiredService<UserManager<User>>();

    [SetUp]
    public void SetUp()
    {
        var collection = new ServiceCollection();
        collection.AddLogging();
        collection.AddDbContext<AppDbContext>(options => options.UseInMemoryDatabase(Guid.NewGuid().ToString()));
        collection.AddIdentityCore<User>(options => options.User.AllowedUserNameCharacters += "#")
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<AppDbContext>();
        services = collection.BuildServiceProvider();
        db.Users.AddRange(
            new User { Id = "a", DisplayName = "Alex", Tag = "123" },
            new User { Id = "b", DisplayName = "Alex", Tag = "124" },
            new User { Id = "c", DisplayName = "Alex", Tag = "345" });
        db.SaveChanges();
    }

    [TearDown]
    public void TearDown() => services.Dispose();

    protected int AddRequest(FriendRequestStatus status)
    {
        var request = new FriendRequest { SenderId = "a", ReceiverId = "b", Status = status };
        db.FriendRequests.Add(request);
        db.SaveChanges();
        return request.Id;
    }
}
