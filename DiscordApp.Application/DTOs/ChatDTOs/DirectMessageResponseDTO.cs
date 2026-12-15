namespace DiscordApp.Application.DTOs.ChatDTOs;

public class DirectMessageResponseDto
{
    public int Id { get; set; }
    public string SenderId { get; set; } = string.Empty;
    public string ReceiverId { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string? InviteCode { get; set; }
    public string? InviteServerName { get; set; }
    public string? InviteServerImage { get; set; }
    public DateTime SentAt { get; set; }
}