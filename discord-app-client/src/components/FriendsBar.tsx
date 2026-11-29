import UserAvatar from "./UserAvatar";
import styles from "../css/FriendsBar.module.css";
import type { FriendDto } from "../types/friend";

interface FriendsBarProps {
  friends: FriendDto[];
  activeFriendId?: string | null;
  onSelectFriend?: (friendId: string) => void;
  onAddFriend?: () => void;
  onShowRequests?: () => void;
}

export default function FriendsBar({
  friends,
  activeFriendId,
  onSelectFriend,
  onAddFriend,
  onShowRequests,
}: FriendsBarProps) {
  return (
    <>
      <button
        className={styles.addFriendButton}
        onClick={onAddFriend}
      >
        + Friends
      </button>

      <button
        className={styles.friendButton}
        onClick={onShowRequests}
      >
        Friend Requests
      </button>

      {friends.map((friend) => (
        <button
          key={friend.id}
          className={`${styles.friendButton} ${
            activeFriendId === friend.id ? styles.active : ""
          }`}
          onClick={() => onSelectFriend?.(friend.id)}
        >
          <div className={styles.avatarContainer}>
            <UserAvatar
              userName={friend.userName}
              image={friend.image}
              size={36}
            />

            <span
              className={`${styles.statusCircle} ${
                friend.status === "Online"
                  ? styles.online
                  : styles.offline
              }`}
            />
          </div>

          <span className={styles.username}>
            {friend.userName}
          </span>
        </button>
      ))}
    </>
  );
}
