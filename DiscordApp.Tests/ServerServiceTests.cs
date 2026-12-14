namespace DiscordApp.Tests;

public class ServerServiceTests : ServiceTests
{
    [Test]
    public async Task CreateServer_RegistersCreatorAsOwner()
    {
        var result = await new ServerService(db, null!).CreateServerAsync("a", new() { Name = "Music" });
        Assert.That(result.IsSuccess, Is.True);
        var member = db.ServerMembers.AsNoTracking().Single();
        Assert.That(member.ServerInfoId, Is.EqualTo(result.Value!.Id));
        Assert.That(member.UserId, Is.EqualTo("a"));
        Assert.That(member.Role, Is.EqualTo(ServerRole.Owner));
    }

    private readonly record struct TestServer(ServerService Service, int Id);

    private async Task<TestServer> CreateServer()
    {
        var servers = new ServerService(db, null!);
        var created = await servers.CreateServerAsync("a", new() { Name = "Music" });
        return new(servers, created.Value!.Id);
    }

    [Test]
    public async Task OnlyOwnerCanDeleteServer()
    {
        var (servers, id) = await CreateServer();
        Assert.That((await servers.DeleteServerAsync(id, "b")).Type, Is.EqualTo(ResultType.BadRequest));
        Assert.That((await servers.GetUserServersAsync("b")).Value, Is.Empty);
        Assert.That((await servers.GetUserServersAsync("a")).Value!.Single().Id, Is.EqualTo(id));
        Assert.That((await servers.DeleteServerAsync(id, "a")).IsSuccess, Is.True);
        Assert.That(db.ServerInfos, Is.Empty);
    }

    [Test]
    public async Task Members_CanViewRosterAndChannelsButOnlyOwnerCreatesChats()
    {
        var (servers, id) = await CreateServer();
        db.ServerMembers.Add(new() { ServerInfoId = id, UserId = "b", Role = ServerRole.Member });
        await db.SaveChangesAsync();
        var members = await servers.GetServerMembersAsync(id, "b");
        Assert.That(members.Value!.Select(m => m.Id), Is.EquivalentTo(new[] { "a", "b" }));
        var denied = await servers.CreateChatAsync(id, "b", new() { Name = "private" });
        Assert.That(denied.Type, Is.EqualTo(ResultType.BadRequest));
        var chat = await servers.CreateChatAsync(id, "a", new() { Name = "general" });
        Assert.That(chat.IsSuccess, Is.True);
        Assert.That((await servers.GetChatAsync(id, "b")).Value!.Single().Name, Is.EqualTo("general"));
        var voice = await servers.CreateVoiceChannelAsync(id, "b", new() { Name = "lounge" });
        Assert.That(voice.IsSuccess, Is.True);
        Assert.That((await servers.GetVoiceChannelsAsync(id, "a")).Value!.Single().Name, Is.EqualTo("lounge"));
    }

    [Test]
    public async Task NonMember_CannotAccessRosterOrChannels()
    {
        var (servers, id) = await CreateServer();
        Assert.That((await servers.GetServerMembersAsync(id, "c")).IsSuccess, Is.False);
        Assert.That((await servers.GetChatAsync(id, "c")).IsSuccess, Is.False);
        Assert.That((await servers.GetVoiceChannelsAsync(id, "c")).IsSuccess, Is.False);
        var result = await servers.CreateVoiceChannelAsync(id, "c", new() { Name = "lounge" });
        Assert.That(result.IsSuccess, Is.False);
        Assert.That(db.ServerVoiceChannels, Is.Empty);
    }

    [Test]
    public async Task ChatHistory_ReturnsLatestPageInChronologicalOrder()
    {
        var (servers, id) = await CreateServer();
        var chat = await servers.CreateChatAsync(id, "a", new() { Name = "general" });
        var chatId = chat.Value!.Id;
        db.ServerChatMessages.AddRange(
            new ServerChatMessage { ServerChatId = chatId, SenderId = "a", Content = "old" },
            new ServerChatMessage { ServerChatId = chatId, SenderId = "b", Content = "hello" },
            new ServerChatMessage { ServerChatId = chatId, SenderId = "a", Content = "hi" });
        await db.SaveChangesAsync();
        var latest = await servers.GetServerChatMessagesAsync(chatId, id, "a", 1, 2);
        Assert.That(latest.Value!.Select(m => m.Content), Is.EqualTo(new[] { "hello", "hi" }));
        Assert.That(latest.Value!.Select(m => m.IsMine), Is.EqualTo(new[] { false, true }));
        var older = await servers.GetServerChatMessagesAsync(chatId, id, "a", 2, 2);
        Assert.That(older.Value!.Single().Content, Is.EqualTo("old"));
        Assert.That((await servers.GetServerChatMessagesAsync(chatId, id, "c")).IsSuccess, Is.False);
    }
}
