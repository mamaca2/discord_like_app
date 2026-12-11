using DiscordApp.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace DiscordApp.Api.Hubs.Calling;

[Authorize]
public class ServerVoiceHub(IAppDbContext dbContext, ServerVoiceRooms rooms) : Hub
{
    public async Task<VoiceParticipant[]> JoinVoiceChannel(int serverId, int channelId)
    {
        var userId = Context.UserIdentifier;
        var cancellation = Context.ConnectionAborted;

        var canJoin = userId != null && await dbContext.ServerVoiceChannels
            .AnyAsync(channel => channel.Id == channelId && channel.ServerId == serverId &&
                dbContext.ServerMembers.Any(member =>
                    member.ServerInfoId == serverId && member.UserId == userId), cancellation);

        if (!canJoin)
            throw new HubException("You cannot access this voice channel.");

        var name = await dbContext.Users.Where(user => user.Id == userId)
            .Select(user => user.DisplayName ?? user.UserName)
            .SingleOrDefaultAsync(cancellation);

        var participant = new VoiceParticipant(Context.ConnectionId, name ?? "Server member");
        var peers = rooms.Join(channelId, participant);
        if (peers.Length > 0)
        {
            await Clients.Clients(peers.Select(peer => peer.ConnectionId).ToArray())
                .SendAsync("VoiceParticipantJoined", participant);
        }

        return peers;
    }

    public async Task SendVoiceDescription(string recipient, string type, string sdp)
    {
        if (type is not ("offer" or "answer") || string.IsNullOrWhiteSpace(sdp))
            throw new HubException("Invalid voice description.");

        if (rooms.CanSignal(Context.ConnectionId, recipient))
        {
            await Clients.Client(recipient)
                .SendAsync("VoiceDescription", Context.ConnectionId, type, sdp);
        }
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var peers = rooms.Leave(Context.ConnectionId);
        if (peers.Length > 0)
            await Clients.Clients(peers).SendAsync("VoiceParticipantLeft", Context.ConnectionId);

        await base.OnDisconnectedAsync(exception);
    }
}
