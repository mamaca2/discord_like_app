import { useCallback, useRef, useState } from "react";

export function waitForIce(
    peer: RTCPeerConnection
): Promise<void> {
    if (peer.iceGatheringState === "complete") {
        return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
        const handler = () => {
            if (peer.iceGatheringState !== "complete") {
                return;
            }

            clearTimeout(timeout);

            peer.removeEventListener(
                "icegatheringstatechange",
                handler
            );

            resolve();
        };

        const timeout = setTimeout(() => {
            peer.removeEventListener(
                "icegatheringstatechange",
                handler
            );

            reject(new Error("ICE gathering timed out"));
        }, 15000);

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
        localStreamRef.current
            ?.getTracks()
            .forEach(track => track.stop());

        localStreamRef.current = null;

        const peer = peerConnectionRef.current;
        peerConnectionRef.current = null;

        peer?.close();

        setRemoteStream(null);
    }, []);

    const initializePeerConnection = useCallback(async () => {
        const peer = new RTCPeerConnection({
            iceServers: [
                {
                    urls: "stun:stun.l.google.com:19302"
                }
            ]
        });

        peerConnectionRef.current = peer;

        peer.ontrack = event => {
            if (peerConnectionRef.current !== peer) {
                return;
            }

            setRemoteStream(
                event.streams[0] ??
                new MediaStream([event.track])
            );
        };

        peer.onconnectionstatechange = () => {
            if (peerConnectionRef.current === peer) {
                console.log(
                    "WebRTC state:",
                    peer.connectionState
                );
            }
        };

        const stream =
            await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: false
            });

        if (peerConnectionRef.current !== peer) {
            stream.getTracks().forEach(track => {
                track.stop();
            });

            throw new Error("Call closed");
        }

        localStreamRef.current = stream;

        stream.getTracks().forEach(track => {
            peer.addTrack(track, stream);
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