namespace DiscordApp.Tests;

public class AuthenticationServiceTests : ServiceTests
{
    [TestCase("123", 10, ResultType.Success)]
    [TestCase("456", 10, ResultType.BadRequest)]
    [TestCase("123", -10, ResultType.BadRequest)]
    public async Task VerifyCode_OnlyVerifiesMatchingUnexpiredCode(string code, int minutes, ResultType expected)
    {
        var auth = CreateAuth(new Mailbox());
        db.PendingRegistrations.Add(new()
        {
            Email = "a@example.org", Code = "123", ExpiresAt = DateTime.UtcNow.AddMinutes(minutes)
        });
        await db.SaveChangesAsync();

        var result = await auth.VerifyCodeAsync(new() { Email = "a@example.org", Code = code });

        Assert.That(result.Type, Is.EqualTo(expected));
        Assert.That(db.PendingRegistrations.AsNoTracking().Single().IsVerified, Is.EqualTo(expected == ResultType.Success));
    }

    private sealed class Mailbox : DiscordApp.Application.Interfaces.IEmailSender
    {
        public string Recipient { get; private set; } = "";
        public string Body { get; private set; } = "";

        public Task SendEmailAsync(string toEmail, string subject, string htmlBody)
        {
            Recipient = toEmail;
            Body = htmlBody;
            return Task.CompletedTask;
        }
    }

    private AuthenticationService CreateAuth(Mailbox mail)
    {
        var config = new Microsoft.Extensions.Configuration.ConfigurationManager
        {
            ["JwtSettings:Key"] = new string('x', 64),
            ["JwtSettings:DurationInMinutes"] = "10"
        };
        return new(Users, services.GetRequiredService<RoleManager<IdentityRole>>(),
            db, Users.PasswordHasher, mail, config);
    }

    [Test]
    public async Task Registration_RequiresVerificationThenCreatesUserWhoCanLogIn()
    {
        const string email = "new@example.org";
        const string password = "Example123!";
        var mail = new Mailbox();
        var auth = CreateAuth(mail);
        await services.GetRequiredService<RoleManager<IdentityRole>>().CreateAsync(new("User"));
        var started = await auth.StartRegistrationAsync(new() { Email = email, Password = password });
        Assert.That(started.IsSuccess, Is.True);
        var pending = db.PendingRegistrations.Single();
        Assert.That(mail.Recipient, Is.EqualTo(email));
        Assert.That(mail.Body, Does.Contain(pending.Code));
        Assert.That(pending.PasswordHash, Is.Not.EqualTo(password));

        var early = await auth.CompleteRegistrationAsync(new() { Email = email, Username = "Sam" });
        Assert.That(early.Type, Is.EqualTo(ResultType.BadRequest));
        await auth.VerifyCodeAsync(new() { Email = email, Code = pending.Code });
        var registered = await auth.CompleteRegistrationAsync(new() { Email = email, Username = "Sam" });
        Assert.That(registered.IsSuccess, Is.True);
        Assert.That(db.PendingRegistrations, Is.Empty);
        var user = await Users.FindByEmailAsync(email);
        Assert.That(user!.EmailConfirmed, Is.True);
        Assert.That(await Users.IsInRoleAsync(user, "User"), Is.True);

        var wrong = await auth.LoginAsync(new() { Email = email, Password = "wrong" });
        Assert.That(wrong.IsSuccess, Is.False);
        var login = await auth.LoginAsync(new() { Email = email, Password = password });
        Assert.That(login.IsSuccess, Is.True);
        var jwt = new System.IdentityModel.Tokens.Jwt.JwtSecurityTokenHandler().ReadJwtToken(login.Value);
        Assert.That(jwt.Claims.Any(c => c.Type == System.Security.Claims.ClaimTypes.NameIdentifier
            && c.Value == user.Id), Is.True);
    }
}
