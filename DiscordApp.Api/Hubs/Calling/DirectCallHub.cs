using DiscordApp.Application.Interfaces;
using DiscordApp.Application.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace DiscordApp.Api.Hubs.Calling;

[Authorize]
public class DirectCallHub(
    IDirectCallService directCallService
) : Hub
{
    public async Task<DirectCallDto> StartCall(
        string receiverId,
        bool isVideo)
    {
        var callerId = Context.UserIdentifier
            ?? throw new HubException("Unauthorized");

        var result = await directCallService.CreateDirectCall(
            callerId,
            receiverId,
            isVideo);

        if (!result.IsSuccess)
            throw new HubException("Cannot start call.");

        var call = result.Value!;

        await Clients.Caller.SendAsync("CallStarted", call);

        await Clients.User(call.ReceiverId)
            .SendAsync("IncomingCall", call);

        return call;
    }

    public async Task AcceptCall(string callId)
    {
        var receiverId = Context.UserIdentifier
            ?? throw new HubException("Unauthorized");

        var result = directCallService.AcceptDirectCall(
            callId,
            receiverId);

        if (!result.IsSuccess)
            throw new HubException("Cannot accept call.");

        var call = result.Value!;

        await Clients.Caller.SendAsync("CallReady", call);

        await Clients.User(call.CallerId)
            .SendAsync("CallAccepted", call);
    }

    public async Task RejectCall(string callId)
    {
        var receiverId = Context.UserIdentifier
            ?? throw new HubException("Unauthorized");

        var result = await directCallService.RejectDirectCallAsync(
            callId,
            receiverId);

        if (!result.IsSuccess)
            throw new HubException("Cannot decline call.");

        var call = result.Value!;

        await Clients.Users(call.CallerId, call.ReceiverId)
            .SendAsync("CallRejected", call);
    }

    public async Task EndCall(string callId)
    {
        var userId = Context.UserIdentifier
            ?? throw new HubException("Unauthorized");

        var result = directCallService.EndDirectCall(
            callId,
            userId);

        if (!result.IsSuccess)
            throw new HubException("Cannot end call.");

        var call = result.Value!;

        await Clients.Users(call.CallerId, call.ReceiverId)
            .SendAsync("CallEnded", call);
    }

    public async Task SendOffer(string callId, string sdp)
    {
        var userId = Context.UserIdentifier
            ?? throw new HubException("Unauthorized");

        var peerId = directCallService.GetPeer(callId, userId)
            ?? throw new HubException("Invalid call.");

        await Clients.User(peerId)
            .SendAsync("ReceiveOffer", callId, sdp);
    }

    public async Task SendAnswer(string callId, string sdp)
    {
        var userId = Context.UserIdentifier
            ?? throw new HubException("Unauthorized");

        var peerId = directCallService.GetPeer(callId, userId)
            ?? throw new HubException("Invalid call.");

        await Clients.User(peerId)
            .SendAsync("ReceiveAnswer", callId, sdp);
    }
}