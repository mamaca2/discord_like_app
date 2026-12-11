using Microsoft.AspNetCore.SignalR;

namespace DiscordApp.Api.Hubs.Calling;

public record VoiceParticipant(string ConnectionId, string Name);

public class ServerVoiceRooms
{
    private readonly object gate = new();
    private readonly Dictionary<string, (int ChannelId, VoiceParticipant Participant)> connections = new();

    public VoiceParticipant[] Join(int channelId, VoiceParticipant participant)
    {
        lock (gate)
        {
            if (connections.ContainsKey(participant.ConnectionId))
                throw new HubException("Already connected to a voice channel.");

            var peers = connections.Values
                .Where(entry => entry.ChannelId == channelId)
                .Select(entry => entry.Participant)
                .ToArray();

            if (peers.Length >= 7)
                throw new HubException("This voice channel is full.");

            connections.Add(participant.ConnectionId, (channelId, participant));
            return peers;
        }
    }

    public bool CanSignal(string sender, string recipient)
    {
        lock (gate)
        {
            return sender != recipient &&
                connections.TryGetValue(sender, out var source) &&
                connections.TryGetValue(recipient, out var target) &&
                source.ChannelId == target.ChannelId;
        }
    }

    public string[] Leave(string connectionId)
    {
        lock (gate)
        {
            if (!connections.Remove(connectionId, out var leaving))
                return [];

            return connections.Values
                .Where(entry => entry.ChannelId == leaving.ChannelId)
                .Select(entry => entry.Participant.ConnectionId)
                .ToArray();
        }
    }
}
