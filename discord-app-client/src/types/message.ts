export interface DirectMessageResponseDto {
  id: number;
  senderId: string;
  receiverId: string;
  content: string;
  sentAt: string;
  inviteCode?: string | null;
  inviteServerName?: string | null;
  inviteServerImage?: string | null;
  senderImage?: string | null;
}

export interface ServerChatMessageDto {
  id: number;
  chatId: number;
  senderId: string;
  content: string;
  isMine: boolean;
  senderImage?: string | null;
}