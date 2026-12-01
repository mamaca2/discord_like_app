import type { DirectCallDto } from "../../types/call";
import UserAvatar from "../UserAvatar";
import styles from "../../css/callingCss/IncomingCall.module.css";

interface IncomingCallProps {
  call: DirectCallDto;
  callerName: string;
  callerImage?: string | null;
  onAccept: () => void;
  onReject: () => void;
}

export default function IncomingCall({
  call,
  callerName,
  callerImage,
  onAccept,
  onReject
}: IncomingCallProps) {
  return (
    <div className={styles.overlay}>
      <div className={styles.popup}>
        <UserAvatar
          userName={callerName}
          image={callerImage}
          size={80}
        />

        <h2>{callerName}</h2>

        <p>
          Incoming {call.isVideo ? "video" : "voice"} call...
        </p>

        <div className={styles.actions}>
          <button
            className={styles.rejectButton}
            onClick={onReject}
          >
            Reject
          </button>

          <button
            className={styles.acceptButton}
            onClick={onAccept}
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}