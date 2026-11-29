export interface FriendRequestDto {
  id: number;
  senderId: string;
  senderUserName: string;
  senderTag: string;
  senderImage?: string | null;

  receiverId: string;
  receiverUserName: string;
  receiverTag: string;
  receiverImage?: string | null;

  sentAt: string;
}
