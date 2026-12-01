using DiscordApp.Application.DTOs;
using DiscordApp.Application.Interfaces;
using DiscordApp.Domain.Enums;
using DiscordApp.Domain.Models;
using Microsoft.EntityFrameworkCore;

namespace DiscordApp.Application.Services.CallingServices;

public class DirectCallService(
    IAppDbContext dbContext,
    DirectCallStore callStore
) : IDirectCallService
{
    public async Task<Result<DirectCallDto>> CreateDirectCall(
        string callerId,
        string receiverId,
        bool isVideo)
    {
        if (callerId == receiverId)
            return Result<DirectCallDto>.Failure(
                DirectCallErrors.CannotCallYourself);

        var areFriends = await dbContext.FriendRequests.AnyAsync(f =>
            f.Status == FriendRequestStatus.Accepted &&
            (
                (f.SenderId == callerId &&
                 f.ReceiverId == receiverId) ||
                (f.SenderId == receiverId &&
                 f.ReceiverId == callerId)
            ));

        if (!areFriends)
            return Result<DirectCallDto>.Failure(
                DirectCallErrors.NotFriends);

        var call = new ActiveDirectCall
        {
            CallerId = callerId,
            ReceiverId = receiverId,
            IsVideo = isVideo,
            IsAccepted = false
        };

        if (!callStore.TryAdd(call))
            return Result<DirectCallDto>.Failure(
                DirectCallErrors.UserBusy);

        return Result<DirectCallDto>.Success(new DirectCallDto
        {
            Id = call.Id,
            CallerId = call.CallerId,
            ReceiverId = call.ReceiverId,
            IsVideo = call.IsVideo,
            IsAccepted = call.IsAccepted
        });
    }
    
    public Result<DirectCallDto> AcceptDirectCall(
        string callId,
        string receiverId)
    {
        var call = callStore.Accept(callId, receiverId);

        if (call == null)
            return Result<DirectCallDto>.Failure(
                DirectCallErrors.CannotAcceptCall);

        return Result<DirectCallDto>.Success(new DirectCallDto
        {
            Id = call.Id,
            CallerId = call.CallerId,
            ReceiverId = call.ReceiverId,
            IsVideo = call.IsVideo,
            IsAccepted = call.IsAccepted
        });
    }
    
    public async Task<Result<DirectCallDto>> RejectDirectCallAsync(
        string callId,
        string receiverId)
    {
        var call = callStore.Decline(callId, receiverId);

        if (call == null)
            return Result<DirectCallDto>.Failure(
                DirectCallErrors.CannotDeclineCall);

        var message = new DirectMessage
        {
            SenderId = call.CallerId,
            ReceiverId = call.ReceiverId,
            MessageType = call.IsVideo
                ? DirectMessageType.VideoCall
                : DirectMessageType.VoiceCall,
            CallOutcome = CallOutcome.Rejected,
            SentAt = DateTime.UtcNow
        };

        dbContext.DirectMessages.Add(message);

        await dbContext.SaveChangesAsync();

        return Result<DirectCallDto>.Success(new DirectCallDto
        {
            Id = call.Id,
            CallerId = call.CallerId,
            ReceiverId = call.ReceiverId,
            IsVideo = call.IsVideo,
            IsAccepted = call.IsAccepted
        });
    }

    public Result<DirectCallDto> EndDirectCall(
        string callId,
        string userId)
    {
        var call = callStore.End(callId, userId);

        if (call == null)
            return Result<DirectCallDto>.Failure(
                DirectCallErrors.CannotEndCall);

        return Result<DirectCallDto>.Success(new DirectCallDto
        {
            Id = call.Id,
            CallerId = call.CallerId,
            ReceiverId = call.ReceiverId,
            IsVideo = call.IsVideo,
            IsAccepted = call.IsAccepted
        });
    }
    
    public string? GetPeer(string callId, string userId)
    {
        return callStore.GetPeer(callId, userId);
    }
}