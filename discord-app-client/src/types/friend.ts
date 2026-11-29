export type UserStatus = "Online" | "Offline";

export interface FriendDto {
  id: string;
  userName: string;
  tag: string;
  image?: string;
  status: UserStatus;
}

export interface AddFriendDto {
  username: string;
  tag: string;
}