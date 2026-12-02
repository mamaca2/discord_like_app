import type { FriendDto } from "./friend";

export interface ServerDto {
  id: number;
  name: string;
  image?: string;
  ownerId: string;
  memberCount: number;
}

export interface ServerChatDto {
  id: number;
  name: string;
  serverId: number;
}

export interface ServerChatMessageDto {
  id: number;
  chatId: number;
  senderId: string;
  content: string;
  isMine: boolean;
  senderImage?: string | null;
}

export interface ServerMemberDto {
  id: string;
  userName: string;
  image?: string | null;
  role: string;
}

export interface ServerVoiceChannelDto {
  id: number;
  serverId: number;
  name: string;
}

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