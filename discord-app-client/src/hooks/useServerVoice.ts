import { useEffect, useRef, useState } from "react";
import { createServerVoiceSession, type VoiceParticipant } from "../services/voiceCallService";
import type { ServerVoiceChannelDto } from "../types/server";

export function useServerVoice(token: string) {
    const session = useRef<ReturnType<typeof createServerVoiceSession> | null>(null);
    const [channel, setChannel] = useState<ServerVoiceChannelDto | null>(null);
    const [joining, setJoining] = useState(false);
    const [muted, setMuted] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [participants, setParticipants] = useState<VoiceParticipant[]>([]);
    const [audio, setAudio] = useState<Record<string, MediaStream>>({});

    useEffect(() => () => {
        session.current?.close();
        session.current = null;
    }, [token]);

    function leave() {
        session.current?.close();
        session.current = null;
        setChannel(null);
        setJoining(false);
        setMuted(false);
        setError(null);
        setParticipants([]);
        setAudio({});
    }

    async function join(nextChannel: ServerVoiceChannelDto) {
        if (channel?.id === nextChannel.id) return;
        leave();
        setChannel(nextChannel);
        setJoining(true);

        const next = createServerVoiceSession(token, nextChannel, {
            participants: setParticipants,
            audio: (id, stream) => setAudio(previous => ({ ...previous, [id]: stream })),
            left: id => setAudio(previous => {
                const updated = { ...previous };
                delete updated[id];
                return updated;
            }),
            error: setError,
            disconnected: () => {
                leave();
                setError("Voice connection lost. Select the channel to rejoin.");
            }
        });
        session.current = next;

        try {
            await next.join();
            if (session.current === next) setJoining(false);
        } catch (failure) {
            if (session.current !== next) return;
            leave();
            setError(failure instanceof DOMException && failure.name === "NotAllowedError"
                ? "Allow microphone access to join voice."
                : failure instanceof Error ? failure.message : "Could not join the voice channel.");
        }
    }

    function toggleMute() {
        session.current?.setMuted(!muted);
        setMuted(!muted);
    }

    return { channel, joining, muted, error, participants, audio, join, leave, toggleMute };
}
