using DiscordApp.Domain.Common;

namespace DiscordApp.Domain.Constants;

public static class DirectCallErrors
{
    public static readonly Error CannotCallYourself = new(
        "DirectCall.CannotCallYourself",
        "You cannot call yourself.");

    public static readonly Error NotFriends = new(
        "DirectCall.NotFriends",
        "You can only call your friends.");

    public static readonly Error UserBusy = new(
        "DirectCall.UserBusy",
        "One of the users is already in a call.");
        
    public static readonly Error CannotAcceptCall = new(
        "DirectCall.CannotAcceptCall",
        "The call cannot be accepted.");

    public static readonly Error CannotDeclineCall = new(
        "DirectCall.CannotDeclineCall",
        "The call cannot be Declined.");
    public static readonly Error CannotEndCall = new(
        "DirectCall.CannotEndCall",
        "The call cannot be ended.");
}