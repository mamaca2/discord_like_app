namespace DiscordApp.Application.DTOs.ServerDTOs.VoiceChannelDtos;

public class ServerVoiceChannelDto
{
    public int Id { get; set; }
    public int ServerId { get; set; }
    public string Name { get; set; } = string.Empty;
}
