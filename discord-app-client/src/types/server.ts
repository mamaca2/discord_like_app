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

export interface ServerMemberDto{
  id: string;
  userName: string;
  image?: string | null;
  role: string;
}