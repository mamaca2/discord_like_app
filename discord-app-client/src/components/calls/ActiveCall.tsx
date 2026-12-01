import type { DirectCallDto } from "../../types/call";
import styles from "../../css/callingCss/ActiveCall.module.css";

interface ActiveCallProps {
    call: DirectCallDto;
    remoteStream: MediaStream | null;
    onEndCall: () => void;
}

export default function ActiveCall({
    call,
    remoteStream,
    onEndCall
}: ActiveCallProps) {
    return (
        <>
            <div className={styles.callPanel}>
                <span>
                    {call.isAccepted
                        ? "Call accepted"
                        : "Calling..."}
                </span>

                <button
                    type="button"
                    className={styles.endCallButton}
                    onClick={onEndCall}
                >
                    {call.isAccepted
                        ? "End call"
                        : "Cancel call"}
                </button>
            </div>

            {remoteStream && (
                <audio
                    autoPlay
                    controls
                    ref={element => {
                        if (
                            element &&
                            element.srcObject !== remoteStream
                        ) {
                            element.srcObject = remoteStream;
                        }
                    }}
                />
            )}
        </>
    );
}