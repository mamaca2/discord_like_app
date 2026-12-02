namespace DiscordApp.Domain.Models;

public class ServerVoiceChannel
{
    public int Id { get; set; }
    public int ServerId { get; set; }
    public string Name { get; set; } = string.Empty;

    public ServerInfo Server { get; set; } = null!;
}
