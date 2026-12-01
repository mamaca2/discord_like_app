using DiscordApp.Application.DTOs;

namespace DiscordApp.Application.Interfaces;

public interface IDirectCallService
{
    Task<Result<DirectCallDto>> CreateDirectCall(
        string callerId,
        string receiverId,
        bool isVideo);

    Result<DirectCallDto> AcceptDirectCall(
        string callId,
        string receiverId);

    Task<Result<DirectCallDto>> RejectDirectCallAsync(
        string callId,
        string receiverId);

    Result<DirectCallDto> EndDirectCall(
        string callId,
        string userId);
        
    string? GetPeer(string callId, string userId);
}