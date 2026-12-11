import { useEffect, useRef, useState } from "react";
import type { useServerVoice } from "../../hooks/useServerVoice";
import styles from "../../css/callingCss/ServerVoicePanel.module.css";

function ParticipantAudio({ stream }: { stream: MediaStream }) {
    const audio = useRef<HTMLAudioElement>(null);
    const [blocked, setBlocked] = useState(false);

    useEffect(() => {
        const element = audio.current;
        if (!element) return;

        let active = true;
        element.srcObject = stream;
        void element.play().catch(() => {
            if (active) setBlocked(true);
        });
        return () => {
            active = false;
            element.srcObject = null;
        };
    }, [stream]);

    return (
        <>
            <audio ref={audio} autoPlay />
            {blocked && (
                <button type="button" onClick={() => {
                    void audio.current?.play().then(() => setBlocked(false)).catch(console.error);
                }}>
                    Play audio
                </button>
            )}
        </>
    );
}

export default function ServerVoicePanel({ voice }: { voice: ReturnType<typeof useServerVoice> }) {
    if (!voice.channel && !voice.error) return null;

    return (
        <section className={styles.panel} aria-label="Server voice call">
            {voice.channel && (
                <>
                    <div className={styles.controls}>
                        <strong role="status">
                            {voice.joining ? "Joining " : "Voice connected · "}
                            {voice.channel.name}
                        </strong>
                        <button type="button" disabled={voice.joining} onClick={voice.toggleMute}>
                            {voice.muted ? "Unmute" : "Mute"}
                        </button>
                        <button type="button" onClick={voice.leave}>
                            {voice.joining ? "Cancel" : "Disconnect"}
                        </button>
                    </div>
                    {voice.participants.length > 0 && (
                        <ul className={styles.participants} aria-label="Other participants">
                            {voice.participants.map(participant => (
                                <li key={participant.connectionId}>
                                    {participant.name}
                                    {voice.audio[participant.connectionId] && (
                                        <ParticipantAudio stream={voice.audio[participant.connectionId]} />
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}
            {voice.error && <div role="alert">{voice.error}</div>}
        </section>
    );
}
