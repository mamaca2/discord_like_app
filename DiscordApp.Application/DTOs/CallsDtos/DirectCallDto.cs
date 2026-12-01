namespace DiscordApp.Application.DTOs;

public class DirectCallDto
{
    public string Id { get; set; } = string.Empty;
    public string CallerId { get; set; } = string.Empty;
    public string ReceiverId { get; set; } = string.Empty;
    public bool IsVideo { get; set; }
    public bool IsAccepted { get; set; }
}