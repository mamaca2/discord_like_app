import { useState } from "react";

import type {
    ServerChatDto,
    ServerVoiceChannelDto
} from "../types/server";

import type { FriendDto } from "../types/friend";

import styles from "../css/ServerBar.module.css";

export interface ServerBarProps {
    chats: ServerChatDto[];
    voiceChannels: ServerVoiceChannelDto[];
    friends: FriendDto[];

    onAddChat: (name: string) => Promise<void>;
    onSelectChat: (chat: ServerChatDto) => void;

    onAddVoiceChannel: (name: string) => Promise<void>;
    onJoinVoiceChannel: (channel: ServerVoiceChannelDto) => void;

    onInviteFriend: (friendId: string) => Promise<void>;
}

export default function ServerBar({
    chats,
    voiceChannels,
    friends,
    onAddChat,
    onSelectChat,
    onAddVoiceChannel,
    onJoinVoiceChannel,
    onInviteFriend
}: ServerBarProps) {
    const [showChats, setShowChats] = useState(true);

    const [showVoiceChannels, setShowVoiceChannels] =
        useState(true);

    const [showCreateChat, setShowCreateChat] =
        useState(false);

    const [showCreateVoiceChannel, setShowCreateVoiceChannel] =
        useState(false);

    const [showInviteFriends, setShowInviteFriends] =
        useState(false);

    const [chatName, setChatName] = useState("");

    const [voiceChannelName, setVoiceChannelName] =
        useState("");

    const handleCreateChat = async () => {
        const name = chatName.trim();

        if (!name) return;

        try {
            await onAddChat(name);

            setChatName("");
            setShowCreateChat(false);
            setShowChats(true);
        } catch (error) {
            console.error("Failed to create chat:", error);
        }
    };

    const handleCreateVoiceChannel = async () => {
        const name = voiceChannelName.trim();

        if (!name) return;

        try {
            await onAddVoiceChannel(name);

            setVoiceChannelName("");
            setShowCreateVoiceChannel(false);
            setShowVoiceChannels(true);
        } catch (error) {
            console.error(
                "Failed to create voice channel:",
                error
            );
        }
    };

    const handleInviteFriend = async (friendId: string) => {
        try {
            await onInviteFriend(friendId);
        } catch (error) {
            console.error("Failed to invite friend:", error);
        }
    };

    return (
        <div className={styles.serverBar}>
            <button
                className={styles.inviteButton}
                onClick={() =>
                    setShowInviteFriends(prev => !prev)
                }
            >
                Invite Friends
            </button>

            {showInviteFriends && (
                <div className={styles.inviteFriendsPopup}>
                    <h3>Invite Friends</h3>

                    {friends.map(friend => (
                        <div
                            key={friend.id}
                            className={styles.friendItem}
                        >
                            <span>
                                {friend.userName}#{friend.tag}
                            </span>

                            <button
                                onClick={() =>
                                    handleInviteFriend(friend.id)
                                }
                            >
                                Invite
                            </button>
                        </div>
                    ))}

                    <button
                        onClick={() =>
                            setShowInviteFriends(false)
                        }
                    >
                        Close
                    </button>
                </div>
            )}

            <div className={styles.chatsHeader}>
                <button
                    className={styles.toggleChats}
                    onClick={() => setShowChats(prev => !prev)}
                >
                    {showChats ? "⌄" : "›"} TEXT CHANNELS
                </button>

                <button
                    className={styles.addChatButton}
                    onClick={() => setShowCreateChat(true)}
                >
                    +
                </button>
            </div>

            {showCreateChat && (
                <div className={styles.createChatPopup}>
                    <h3>Create Text Channel</h3>

                    <input
                        type="text"
                        value={chatName}
                        placeholder="Channel name"
                        onChange={event =>
                            setChatName(event.target.value)
                        }
                        onKeyDown={event => {
                            if (event.key === "Enter") {
                                void handleCreateChat();
                            }
                        }}
                    />

                    <button onClick={handleCreateChat}>
                        Create
                    </button>

                    <button
                        onClick={() => {
                            setShowCreateChat(false);
                            setChatName("");
                        }}
                    >
                        Cancel
                    </button>
                </div>
            )}

            {showChats && (
                <div className={styles.chatList}>
                    {chats.map(chat => (
                        <button
                            key={chat.id}
                            className={styles.chatButton}
                            onClick={() => onSelectChat(chat)}
                        >
                            <span className={styles.hash}>
                                #
                            </span>

                            {chat.name}
                        </button>
                    ))}
                </div>
            )}

            <div className={styles.chatsHeader}>
                <button
                    className={styles.toggleChats}
                    onClick={() =>
                        setShowVoiceChannels(prev => !prev)
                    }
                >
                    {showVoiceChannels ? "⌄" : "›"} VOICE CHANNELS
                </button>

                <button
                    className={styles.addChatButton}
                    onClick={() =>
                        setShowCreateVoiceChannel(true)
                    }
                >
                    +
                </button>
            </div>

            {showCreateVoiceChannel && (
                <div className={styles.createChatPopup}>
                    <h3>Create Voice Channel</h3>

                    <input
                        type="text"
                        value={voiceChannelName}
                        placeholder="Channel name"
                        onChange={event =>
                            setVoiceChannelName(event.target.value)
                        }
                        onKeyDown={event => {
                            if (event.key === "Enter") {
                                void handleCreateVoiceChannel();
                            }
                        }}
                    />

                    <button onClick={handleCreateVoiceChannel}>
                        Create
                    </button>

                    <button
                        onClick={() => {
                            setShowCreateVoiceChannel(false);
                            setVoiceChannelName("");
                        }}
                    >
                        Cancel
                    </button>
                </div>
            )}

            {showVoiceChannels && (
                <div className={styles.chatList}>
                    {voiceChannels.map(channel => (
                        <button
                            key={channel.id}
                            className={styles.chatButton}
                            onClick={() =>
                                onJoinVoiceChannel(channel)
                            }
                        >
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                                <path d="M19 5a10 10 0 0 1 0 14" />
                            </svg>

                            {channel.name}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}