using DiscordApp.Domain.Models;

namespace DiscordApp.Application.Services.CallingServices;

public class DirectCallStore
{
    private readonly Dictionary<string, ActiveDirectCall> activeCalls = new();
    private readonly object syncLock = new();

    public bool TryAdd(ActiveDirectCall call)
    {
        lock (syncLock)
        {
            var isBusy = activeCalls.Values.Any(c =>
                c.CallerId == call.CallerId ||
                c.ReceiverId == call.CallerId ||
                c.CallerId == call.ReceiverId ||
                c.ReceiverId == call.ReceiverId);

            if (isBusy)
                return false;

            activeCalls.Add(call.Id, call);

            return true;
        }
    }
    public ActiveDirectCall? Accept(string callId, string receiverId)
    {
        lock (syncLock)
        {
            if (!activeCalls.TryGetValue(callId, out var call))
                return null;

            if (call.ReceiverId != receiverId || call.IsAccepted)
                return null;

            call.IsAccepted = true;

            return call;
        }
    }
    
    public ActiveDirectCall? Decline(string callId, string receiverId)
    {
        lock (syncLock)
        {
            if (!activeCalls.TryGetValue(callId, out var call))
                return null;

            if (call.ReceiverId != receiverId || call.IsAccepted)
                return null;

            activeCalls.Remove(callId);

            return call;
        }
    }

    public ActiveDirectCall? End(string callId, string userId)
    {
        lock (syncLock)
        {
            if (!activeCalls.TryGetValue(callId, out var call))
                return null;

            if (call.CallerId != userId &&
                call.ReceiverId != userId)
                return null;

            if (!call.IsAccepted && call.CallerId != userId)
                return null;

            activeCalls.Remove(callId);

            return call;
        }
    }

    public string? GetPeer(string callId, string userId)
    {
        lock (syncLock)
        {
            if (!activeCalls.TryGetValue(callId, out var call))
                return null;

            if (!call.IsAccepted)
                return null;

            if (call.CallerId == userId)
                return call.ReceiverId;

            if (call.ReceiverId == userId)
                return call.CallerId;

            return null;
        }
    }
}