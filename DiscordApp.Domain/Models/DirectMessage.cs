using DiscordApp.Domain.Enums;

namespace DiscordApp.Domain.Models;

public class DirectMessage
{
    public int Id { get; set; }

    public string SenderId { get; set; } = string.Empty;
    public User? Sender { get; set; }

    public string ReceiverId { get; set; } = string.Empty;
    public User? Receiver { get; set; }

    public int? ServerInviteId { get; set; }
    public ServerInvite? ServerInvite { get; set; }

    public DirectMessageType MessageType { get; set; }
        = DirectMessageType.Text;
    
    public CallOutcome? CallOutcome { get; set; }
    public int? CallDurationSeconds { get; set; }

    public string Content { get; set; } = string.Empty;

    public DateTime SentAt { get; set; } = DateTime.UtcNow;
}