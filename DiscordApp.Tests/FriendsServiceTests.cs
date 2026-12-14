namespace DiscordApp.Tests;

public class FriendsServiceTests : ServiceTests
{
    [TestCase(FriendRequestStatus.Accepted, ResultType.Success, 0)]
    [TestCase(FriendRequestStatus.Pending, ResultType.NotFound, 1)]
    public async Task Unfriend_OnlyRemovesAcceptedRelationships(FriendRequestStatus status, ResultType expected, int remaining)
    {
        AddRequest(status);
        var result = await new FriendsService(db).UnfriendAsync("b", "a");
        Assert.That(result.Type, Is.EqualTo(expected));
        Assert.That(db.FriendRequests.Count(), Is.EqualTo(remaining));
    }

    [TestCase("a", "b")]
    [TestCase("b", "a")]
    public async Task List_OnlyReturnsAcceptedPeers(string user, string peer)
    {
        AddRequest(FriendRequestStatus.Accepted);
        db.FriendRequests.Add(new() { SenderId = user, ReceiverId = "c" });
        await db.SaveChangesAsync();
        var result = await new FriendsService(db).GetFriendsListAsync(user);
        Assert.That(result.Value!.Select(friend => friend.Id), Is.EqualTo(new[] { peer }));
    }
}
