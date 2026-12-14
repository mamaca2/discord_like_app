namespace DiscordApp.Tests;

public class DirectCallServiceTests : ServiceTests
{
    [Test]
    public async Task DirectCall_OnlyReceiverCanAcceptAndEndingReleasesBothUsers()
    {
        AddRequest(FriendRequestStatus.Accepted);
        var calls = new DirectCallService(db, new DirectCallStore());
        var call = await calls.CreateDirectCall("a", "b", true);
        Assert.That(call.IsSuccess, Is.True);
        var id = call.Value!.Id;
        Assert.That(calls.GetPeer(id, "a"), Is.Null);
        Assert.That(calls.AcceptDirectCall(id, "c").IsSuccess, Is.False);
        Assert.That(calls.AcceptDirectCall(id, "b").Value!.IsAccepted, Is.True);
        Assert.That(calls.GetPeer(id, "a"), Is.EqualTo("b"));
        Assert.That(calls.GetPeer(id, "c"), Is.Null);
        Assert.That((await calls.CreateDirectCall("b", "a", false)).IsSuccess, Is.False);
        Assert.That(calls.EndDirectCall(id, "a").IsSuccess, Is.True);
        Assert.That((await calls.CreateDirectCall("b", "a", false)).IsSuccess, Is.True);
    }

    [TestCase(true, DirectMessageType.VideoCall)]
    [TestCase(false, DirectMessageType.VoiceCall)]
    public async Task RejectCall_RecordsOutcomeAndReleasesParticipants(bool video, DirectMessageType type)
    {
        AddRequest(FriendRequestStatus.Accepted);
        var calls = new DirectCallService(db, new DirectCallStore());
        var call = await calls.CreateDirectCall("a", "b", video);
        var rejected = await calls.RejectDirectCallAsync(call.Value!.Id, "b");
        Assert.That(rejected.IsSuccess, Is.True);
        var message = db.DirectMessages.AsNoTracking().Single();
        Assert.That(message.MessageType, Is.EqualTo(type));
        Assert.That(message.CallOutcome, Is.EqualTo(CallOutcome.Rejected));
        Assert.That((await calls.CreateDirectCall("a", "b", video)).IsSuccess, Is.True);
    }
}
