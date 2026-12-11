import { HubConnectionBuilder } from "@microsoft/signalr";
import { waitForIce } from "../hooks/useWebRTC";
import type { ServerVoiceChannelDto } from "../types/server";

export interface VoiceParticipant {
    connectionId: string;
    name: string;
}

interface VoiceEvents {
    participants: (participants: VoiceParticipant[]) => void;
    audio: (connectionId: string, stream: MediaStream) => void;
    left: (connectionId: string) => void;
    error: (message: string) => void;
    disconnected: () => void;
}

export function createServerVoiceSession(
    token: string,
    channel: ServerVoiceChannelDto,
    events: VoiceEvents
) {
    const connection = new HubConnectionBuilder()
        .withUrl("/hubs/server-voice", { accessTokenFactory: () => token })
        .build();

    const participants = new Map<string, VoiceParticipant>();
    const departed = new Set<string>();
    const peers = new Map<string, RTCPeerConnection>();
    let stream: MediaStream | undefined;
    let closed = false;

    function addParticipant(participant: VoiceParticipant) {
        if (closed || departed.has(participant.connectionId)) return;
        participants.set(participant.connectionId, participant);
        events.participants([...participants.values()]);
    }

    function createPeer(id: string) {
        if (!stream) throw new Error("Microphone is unavailable.");

        const configuredServers = import.meta.env.VITE_SERVER_VOICE_ICE_SERVERS;
        const iceServers: RTCIceServer[] = configuredServers
            ? JSON.parse(configuredServers)
            : [{ urls: "stun:stun.l.google.com:19302" }];
        const peer = new RTCPeerConnection({ iceServers });
        peers.set(id, peer);

        for (const track of stream.getAudioTracks()) {
            peer.addTrack(track, stream);
        }

        peer.ontrack = event => {
            if (!closed && peers.get(id) === peer) {
                events.audio(id, event.streams[0] ?? new MediaStream([event.track]));
            }
        };
        peer.onconnectionstatechange = () => {
            if (!closed && peers.get(id) === peer && peer.connectionState === "failed") {
                events.error("Audio connection failed for a participant. Rejoin to try again.");
            }
        };
        return peer;
    }

    async function sendDescription(id: string, peer: RTCPeerConnection) {
        await waitForIce(peer);
        if (closed || peers.get(id) !== peer || !peer.localDescription) return;

        const { type, sdp } = peer.localDescription;
        await connection.invoke("SendVoiceDescription", id, type, sdp);
    }

    function reportPeerError(id: string) {
        if (!closed && !departed.has(id)) {
            events.error("Could not connect audio for a participant. Rejoin to try again.");
        }
    }

    connection.on("VoiceParticipantJoined", addParticipant);
    connection.on("VoiceParticipantLeft", (id: string) => {
        if (closed) return;
        departed.add(id);
        participants.delete(id);
        const peer = peers.get(id);
        peers.delete(id);
        peer?.close();
        events.left(id);
        events.participants([...participants.values()]);
    });
    connection.on("VoiceDescription", async (id: string, type: "offer" | "answer", sdp: string) => {
        if (closed || departed.has(id)) return;
        try {
            if (type === "offer") {
                if (peers.has(id)) return;
                const peer = createPeer(id);
                await peer.setRemoteDescription({ type, sdp });
                await peer.setLocalDescription(await peer.createAnswer());
                await sendDescription(id, peer);
            } else {
                await peers.get(id)?.setRemoteDescription({ type, sdp });
            }
        } catch {
            reportPeerError(id);
        }
    });
    connection.onclose(() => {
        if (closed) return;
        close();
        events.disconnected();
    });

    function close() {
        if (closed) return;
        closed = true;
        for (const peer of peers.values()) peer.close();
        peers.clear();
        stream?.getTracks().forEach(track => track.stop());
        void connection.stop().catch(console.error);
    }

    return {
        async join() {
            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error("Voice calls require HTTPS or localhost and microphone access.");
            }
            const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (closed) {
                microphone.getTracks().forEach(track => track.stop());
                return;
            }
            stream = microphone;
            await connection.start();
            if (closed) return;
            const existing = await connection.invoke<VoiceParticipant[]>(
                "JoinVoiceChannel", channel.serverId, channel.id
            );
            if (closed) return;
            for (const participant of existing) {
                const id = participant.connectionId;
                if (departed.has(id)) continue;
                addParticipant(participant);
                void (async () => {
                    try {
                        const peer = createPeer(id);
                        await peer.setLocalDescription(await peer.createOffer());
                        await sendDescription(id, peer);
                    } catch {
                        reportPeerError(id);
                    }
                })();
            }
        },
        setMuted(muted: boolean) {
            stream?.getAudioTracks().forEach(track => { track.enabled = !muted; });
        },
        close
    };
}
