import styles from "../css/ServerMembersBar.module.css";
import type { ServerMemberDto } from "../types/server";
import UserAvatar from "./UserAvatar";

interface ServerMembersBarProps {
  members: ServerMemberDto[];
  loading: boolean;
  error: string | null;
}

export default function ServerMembersBar({
  members,
  loading,
  error
}: ServerMembersBarProps) {
  return (
    <aside className={styles.membersBar}>
      <div className={styles.header}>
        MEMBERS — {members.length}
      </div>

      {loading && (
        <p className={styles.stateText}>
          Loading members...
        </p>
      )}

      {error && (
        <p className={styles.stateText}>
          {error}
        </p>
      )}

      {!loading && !error && members.map(member => (
        <div
          key={member.id}
          className={styles.memberRow}
        >
          <UserAvatar
            userName={member.userName}
            image={member.image}
            size={36}
          />

          <div className={styles.memberInfo}>
            <span className={styles.memberName}>
              {member.userName}
            </span>

            <span className={styles.memberRole}>
              {member.role}
            </span>
          </div>
        </div>
      ))}
    </aside>
  );
}
