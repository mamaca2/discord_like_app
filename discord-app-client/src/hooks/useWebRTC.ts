import { useCallback, useRef, useState } from "react";

export function waitForIce(peer: RTCPeerConnection): Promise<void> {
    if (peer.iceGatheringState === "complete") {
        return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
        const handler = () => {
            if (peer.iceGatheringState !== "complete") return;

            clearTimeout(timeout);

            peer.removeEventListener(
                "icegatheringstatechange",
                handler
            );

            console.log("ICE gathering completed");

            resolve();
        };

        const timeout = setTimeout(() => {
            peer.removeEventListener(
                "icegatheringstatechange",
                handler
            );

            reject(new Error("ICE gathering timed out"));
        }, 60000);

        peer.addEventListener(
            "icegatheringstatechange",
            handler
        );

        handler();
    });
}

export function useWebRTC() {
    const peerConnectionRef =
        useRef<RTCPeerConnection | null>(null);

    const localStreamRef =
        useRef<MediaStream | null>(null);

    const [remoteStream, setRemoteStream] =
        useState<MediaStream | null>(null);

    const closePeerConnection = useCallback(() => {
        console.log("Closing WebRTC connection");

        localStreamRef.current?.getTracks().forEach(track => {
            track.stop();
        });

        localStreamRef.current = null;

        const peer = peerConnectionRef.current;

        peerConnectionRef.current = null;

        peer?.close();

        setRemoteStream(null);
    }, []);

    const initializePeerConnection = useCallback(async () => {
        console.log("Initializing WebRTC...");

        const peer = new RTCPeerConnection({
            iceServers: [
                {
                    urls: "turn:aws-global-1.c.rstream.io:3478?transport=udp",
                    username: "v1:1796213091:api:-:c388b643f2febd71acdc8849",
                    credential: "OE7VAFroDiGc/Qy3Gg7wtmJgEQNgsb+l7+dNJQpOSs4="
                }
            ],
            iceTransportPolicy: "relay"
        });
        
        peerConnectionRef.current = peer;

        peer.onicecandidate = event => {
            if (event.candidate) {
                console.log(
                    "ICE candidate:",
                    event.candidate.type,
                    event.candidate.protocol
                );
            } else {
                console.log("No more ICE candidates");
            }
        };

        peer.onicecandidateerror = event => {
            console.error("ICE candidate error:", {
                code: event.errorCode,
                message: event.errorText,
                url: event.url
            });
        };

        peer.oniceconnectionstatechange = () => {
            console.log(
                "ICE connection:",
                peer.iceConnectionState
            );
        };

        peer.onicegatheringstatechange = () => {
            console.log(
                "ICE gathering:",
                peer.iceGatheringState
            );
        };

        peer.onsignalingstatechange = () => {
            console.log(
                "Signaling state:",
                peer.signalingState
            );
        };

        peer.onconnectionstatechange = () => {
            if (peerConnectionRef.current !== peer) return;

            console.log(
                "WebRTC state:",
                peer.connectionState
            );
        };

        peer.ontrack = event => {
            if (peerConnectionRef.current !== peer) return;

            console.log(
                "Remote track received:",
                event.track.kind
            );

            const stream =
                event.streams[0] ??
                new MediaStream([event.track]);

            setRemoteStream(stream);

            event.track.onunmute = () => {
                console.log("Remote audio track unmuted");
            };

            event.track.onmute = () => {
                console.log("Remote audio track muted");
            };
        };

        console.log("Requesting microphone access...");

        const stream =
            await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: false
            });

        console.log("Microphone access granted");

        if (peerConnectionRef.current !== peer) {
            stream.getTracks().forEach(track => track.stop());

            throw new Error("Call closed");
        }

        localStreamRef.current = stream;

        stream.getTracks().forEach(track => {
            peer.addTrack(track, stream);

            console.log("Local track added:", {
                kind: track.kind,
                enabled: track.enabled,
                readyState: track.readyState
            });
        });

        return peer;
    }, []);

    return {
        peerConnectionRef,
        localStreamRef,
        remoteStream,
        initializePeerConnection,
        closePeerConnection
    };
}