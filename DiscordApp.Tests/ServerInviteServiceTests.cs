namespace DiscordApp.Tests;

public class ServerInviteServiceTests : ServiceTests
{
    [Test]
    public async Task ServerInvite_RejectsNonOwnerAndReusesActiveInvite()
    {
        var server = await new ServerService(db, null!).CreateServerAsync("a", new() { Name = "Music" });
        var id = server.Value!.Id;
        var invites = new ServerInviteService(db);
        Assert.That((await invites.CreateInviteAsync(id, "b", new())).IsSuccess, Is.False);
        Assert.That(db.ServerInvites, Is.Empty);
        var first = await invites.CreateInviteAsync(id, "a", new());
        var second = await invites.CreateInviteAsync(id, "a", new());
        Assert.That(first.Value!.Code, Is.Not.Empty);
        Assert.That(second.Value!.Code, Is.EqualTo(first.Value.Code));
        Assert.That(db.ServerInvites.Count(), Is.EqualTo(1));
    }

    [Test]
    public async Task SendInvite_LinksMessageAndAllowsOnlyOneUse()
    {
        var server = await new ServerService(db, null!).CreateServerAsync("a", new() { Name = "Music" });
        var invites = new ServerInviteService(db);
        var sent = await invites.CreateInviteAndSendAsync(server.Value!.Id, "a", "b", new() { MaxUses = 1 });
        Assert.That(sent.IsSuccess, Is.True);
        var message = db.DirectMessages.AsNoTracking().Single();
        var invite = db.ServerInvites.AsNoTracking().Single();
        Assert.That(message.ReceiverId, Is.EqualTo("b"));
        Assert.That(message.ServerInviteId, Is.EqualTo(invite.Id));
        Assert.That(sent.Value!.InviteCode, Is.EqualTo(invite.Code));

        Assert.That(sent.Value.InviteServerName, Is.EqualTo("Music"));
        var history = await new DirectMessagesService(db, Users).GetConversationAsync("b", "a");
        var saved = history.Value!.Single();
        Assert.That(saved.InviteCode, Is.EqualTo(invite.Code));
        Assert.That(saved.InviteServerName, Is.EqualTo("Music"));

        var joined = await invites.AcceptInviteAsync(invite.Code, "b");
        Assert.That(joined.Value!.Id, Is.EqualTo(server.Value.Id));
        Assert.That((await invites.AcceptInviteAsync(invite.Code, "c")).Type, Is.EqualTo(ResultType.BadRequest));
        Assert.That(db.ServerInvites.AsNoTracking().Single().Uses, Is.EqualTo(1));
        Assert.That(db.ServerMembers.Select(m => m.UserId), Is.EquivalentTo(new[] { "a", "b" }));
    }

    [Test]
    public async Task ExpiredInvite_DoesNotConsumeUseOrAddMember()
    {
        var server = await new ServerService(db, null!).CreateServerAsync("a", new() { Name = "Music" });
        var invites = new ServerInviteService(db);
        await invites.CreateInviteAsync(server.Value!.Id, "a", new());
        var invite = db.ServerInvites.Single();
        invite.ExpiresAt = DateTime.UtcNow.AddMinutes(-1);
        await db.SaveChangesAsync();
        var result = await invites.AcceptInviteAsync(invite.Code, "b");
        Assert.That(result.Type, Is.EqualTo(ResultType.BadRequest));
        Assert.That(db.ServerInvites.AsNoTracking().Single().Uses, Is.Zero);
        Assert.That(db.ServerMembers.Count(), Is.EqualTo(1));
    }
}
