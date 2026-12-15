import styles from "../../css/chatAreaCss/MessageList.module.css";

export interface MessageDto {
  id: number;
  content: string;
  isMine: boolean;
  sentAt?: string | Date;
  inviteCode?: string | null;
  inviteServerName?: string | null;
  inviteServerImage?: string | null;
  senderImage?: string | null;
}

interface MessageListProps {
  messages: MessageDto[];
  showAvatar?: boolean;
}

export default function MessageList({
  messages,
  showAvatar = false
}: MessageListProps) {
  return (
    <div className={styles.messageList}>
      {messages.map(message => (
        <div
          key={message.id}
          className={`${styles.messageRow} ${
            message.isMine ? styles.mine : styles.theirs
          }`}
        >
          {!message.isMine && showAvatar && (
            <div className={styles.messageAvatar}>
              <span>F</span>
              {message.senderImage && (
                <img
                  src={message.senderImage}
                  alt="User avatar"
                  className={styles.avatarImage}
                  onError={e => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
            </div>
          )}

          <div className={styles.messageStack}>
            {message.inviteCode ? (
              <div className={styles.inviteCard}>
                <div className={styles.inviteHeader}>
                  <div className={styles.serverIcon} aria-hidden="true">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <rect x="2" y="5" width="20" height="14" rx="3" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                    {message.inviteServerImage && (
                      <img
                        key={message.inviteServerImage}
                        src={message.inviteServerImage}
                        alt=""
                        onError={event => { event.currentTarget.hidden = true; }}
                      />
                    )}
                  </div>
                  <div>
                    <p>{message.isMine ? "Invitation sent" : "You're invited"}</p>
                    <h3>{message.inviteServerName || "Server invitation"}</h3>
                  </div>
                </div>

                <a
                  className={styles.inviteLink}
                  href={`/invite/${encodeURIComponent(message.inviteCode)}`}
                >
                  {`${window.location.origin}/invite/${message.inviteCode}`}
                </a>

                {message.isMine ? (
                  <button
                    type="button"
                    className={styles.joinButton}
                    onClick={() => {
                      const url = `${window.location.origin}/invite/${encodeURIComponent(message.inviteCode!)}`;
                      void navigator.clipboard.writeText(url);
                    }}
                  >
                    Copy Invite Link
                  </button>
                ) : (
                  <a
                    className={styles.joinButton}
                    href={`/invite/${encodeURIComponent(message.inviteCode)}`}
                  >
                    Join Server
                  </a>
                )}
              </div>
            ) : (
              <div className={styles.bubble}>
                {message.content}
              </div>
            )}

            {message.sentAt && (
              <span className={styles.timestamp}>
                {new Date(message.sentAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
