namespace DiscordApp.Tests;

public class FriendRequestServiceTests : ServiceTests
{
    [Test]
    public async Task FriendRequest_ReceiverCanAcceptOnce()
    {
        var id = AddRequest(FriendRequestStatus.Pending);
        var requests = new FriendRequestService(db, Users);
        Assert.That((await requests.AcceptAsync(id, "b")).IsSuccess, Is.True);
        Assert.That(db.FriendRequests.AsNoTracking().Single().Status, Is.EqualTo(FriendRequestStatus.Accepted));
        Assert.That((await requests.AcceptAsync(id, "b")).Type, Is.EqualTo(ResultType.BadRequest));
    }

    [Test]
    public async Task FriendRequest_UnrelatedUserCannotDecline()
    {
        var id = AddRequest(FriendRequestStatus.Pending);
        var result = await new FriendRequestService(db, Users).DeclineAsync(id, "c");
        Assert.That(result.Type, Is.EqualTo(ResultType.BadRequest));
        Assert.That(db.FriendRequests.Single().Status, Is.EqualTo(FriendRequestStatus.Pending));
    }

    [Test]
    public async Task Send_PopulatesOnlyTheCorrectIncomingAndOutgoingLists()
    {
        var requests = new FriendRequestService(db, Users);
        var sent = await requests.SendAsync("a", new() { ReceiverId = "b" });
        Assert.That(sent.IsSuccess, Is.True);
        var incoming = await requests.GetIncomingPendingRequestsAsync("b");
        var outgoing = await requests.GetOutgoingPendingRequestsAsync("a");
        Assert.That(incoming.Value!.Single().SenderId, Is.EqualTo("a"));
        Assert.That(outgoing.Value!.Single().ReceiverId, Is.EqualTo("b"));
        Assert.That((await requests.GetIncomingPendingRequestsAsync("a")).Value, Is.Empty);
        Assert.That((await requests.GetOutgoingPendingRequestsAsync("b")).Value, Is.Empty);
        await requests.AcceptAsync(sent.Value!.Id, "b");
        Assert.That((await requests.GetIncomingPendingRequestsAsync("b")).Value, Is.Empty);
        Assert.That((await requests.GetOutgoingPendingRequestsAsync("a")).Value, Is.Empty);
    }

    [TestCase("a", "a", ResultType.BadRequest)]
    [TestCase("a", "missing", ResultType.NotFound)]
    [TestCase("a", "b", ResultType.BadRequest)]
    [TestCase("b", "a", ResultType.BadRequest)]
    public async Task Send_RejectsInvalidOrDuplicateRequests(string from, string to, ResultType type)
    {
        AddRequest(FriendRequestStatus.Pending);
        var result = await new FriendRequestService(db, Users).SendAsync(from, new() { ReceiverId = to });
        Assert.That(result.Type, Is.EqualTo(type));
        Assert.That(db.FriendRequests.Count(), Is.EqualTo(1));
    }
}
