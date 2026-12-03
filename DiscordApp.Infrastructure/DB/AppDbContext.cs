using DiscordApp.Application.Interfaces;
using DiscordApp.Domain.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace DiscordApp.Infrastructure.DB;

public class AppDbContext : IdentityDbContext<User>, IAppDbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<FriendRequest> FriendRequests { get; set; }
    public DbSet<PendingRegistration> PendingRegistrations { get; set; }

    public DbSet<ServerInfo> ServerInfos { get; set; }
    public DbSet<ServerMember> ServerMembers { get; set; }
    public DbSet<ServerInvite> ServerInvites { get; set; }

    public DbSet<DirectMessage> DirectMessages { get; set; }

    public DbSet<ServerChat> ServerChats { get; set; }
    public DbSet<ServerChatMessage> ServerChatMessages { get; set; }

    public DbSet<ActiveDirectCall> ActiveDirectCalls { get; set; }

    public DbSet<ServerVoiceChannel> ServerVoiceChannels { get; set; }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<ServerMember>()
            .HasKey(sm => new { sm.ServerInfoId, sm.UserId });

        builder.Entity<ServerMember>()
            .HasOne(sm => sm.Server)
            .WithMany(s => s.Members)
            .HasForeignKey(sm => sm.ServerInfoId);

        builder.Entity<ServerChat>()
            .HasOne(sc => sc.Server)
            .WithMany(s => s.ServerChats)
            .HasForeignKey(sc => sc.ServerId);

        builder.Entity<ServerChatMessage>()
            .HasOne(cm => cm.ServerChat)
            .WithMany(sc => sc.ChatMessages)
            .HasForeignKey(cm => cm.ServerChatId);

        builder.Entity<ServerChatMessage>()
            .HasOne(cm => cm.Sender)
            .WithMany()
            .HasForeignKey(cm => cm.SenderId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.Entity<DirectMessage>()
            .HasOne(dm => dm.Sender)
            .WithMany()
            .HasForeignKey(dm => dm.SenderId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.Entity<DirectMessage>()
            .HasOne(dm => dm.Receiver)
            .WithMany()
            .HasForeignKey(dm => dm.ReceiverId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}