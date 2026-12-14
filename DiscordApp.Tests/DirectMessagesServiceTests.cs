namespace DiscordApp.Tests;

public class DirectMessagesServiceTests : ServiceTests
{
    [Test]
    public async Task Conversation_IncludesBothDirectionsAndExcludesOtherUsers()
    {
        var messages = new DirectMessagesService(db, Users);
        await messages.SendMessageAsync("a", new() { ReceiverId = "b", Content = "Hello" });
        await messages.SendMessageAsync("c", new() { ReceiverId = "a", Content = "Private" });
        await messages.SendMessageAsync("b", new() { ReceiverId = "a", Content = "Hi" });
        var conversation = await messages.GetConversationAsync("a", "b");
        Assert.That(conversation.Value!.Select(m => m.Content), Is.EqualTo(new[] { "Hello", "Hi" }));
    }

    [Test]
    public async Task BlankMessage_IsRejectedWithoutSaving()
    {
        var result = await new DirectMessagesService(db, Users)
            .SendMessageAsync("a", new() { ReceiverId = "b", Content = "  " });
        Assert.That(result.Type, Is.EqualTo(ResultType.BadRequest));
        Assert.That(db.DirectMessages, Is.Empty);
    }
}
