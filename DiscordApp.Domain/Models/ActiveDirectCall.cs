namespace DiscordApp.Domain.Models;

public class ActiveDirectCall
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string CallerId { get; set; } = string.Empty;
    public string ReceiverId { get; set; } = string.Empty;
    public bool IsVideo { get; set; }
    public bool IsAccepted { get; set; }
}