import { useEffect, useState } from "react";
import * as signalR from "@microsoft/signalr";

import {
    createDirectCallConnection,
    acceptCall,
    rejectCall,
    endCall
} from "../../services/directCallService";

import type { DirectCallDto } from "../../types/call";

import {
    useWebRTC,
    waitForIce
} from "./useWebRTC";

export function useDirectCall(token: string) {
    const [callConnection, setCallConnection] =
        useState<signalR.HubConnection | null>(null);

    const [incomingCall, setIncomingCall] =
        useState<DirectCallDto | null>(null);

    const [currentCall, setCurrentCall] =
        useState<DirectCallDto | null>(null);

    const {
        peerConnectionRef,
        remoteStream,
        initializePeerConnection,
        closePeerConnection
    } = useWebRTC();

    useEffect(() => {
        let cancelled = false;

        let activeCallId: string | null = null;
        let acceptedCallId: string | null = null;
        let outgoingCallId: string | null = null;

        const hub = createDirectCallConnection(token);

        setCallConnection(null);
        setIncomingCall(null);
        setCurrentCall(null);

        const closeActivePeer = () => {
            closePeerConnection();
            activeCallId = null;
        };

        const clearCall = (callId: string) => {
            if (acceptedCallId === callId) {
                acceptedCallId = null;
            }

            if (outgoingCallId === callId) {
                outgoingCallId = null;
            }

            if (activeCallId === callId) {
                closeActivePeer();
            }

            setCurrentCall(current =>
                current?.id === callId ? null : current
            );

            setIncomingCall(current =>
                current?.id === callId ? null : current
            );
        };

        hub.on("IncomingCall", (call: DirectCallDto) => {
            if (cancelled) return;

            setIncomingCall(call);
        });

        hub.on("CallStarted", (call: DirectCallDto) => {
            if (cancelled) return;

            outgoingCallId = call.id;

            setCurrentCall(call);
        });

        hub.on("CallReady", (call: DirectCallDto) => {
            if (cancelled) return;

            acceptedCallId = call.id;

            setCurrentCall(call);

            setIncomingCall(current =>
                current?.id === call.id ? null : current
            );
        });

        hub.on("CallAccepted", async (call: DirectCallDto) => {
            if (
                cancelled ||
                outgoingCallId !== call.id ||
                activeCallId !== null
            ) {
                return;
            }

            acceptedCallId = call.id;
            activeCallId = call.id;

            setCurrentCall(call);

            try {
                const peer =
                    await initializePeerConnection();

                const offer = await peer.createOffer();

                await peer.setLocalDescription(offer);

                await waitForIce(peer);

                if (
                    cancelled ||
                    peerConnectionRef.current !== peer
                ) {
                    return;
                }

                await hub.invoke(
                    "SendOffer",
                    call.id,
                    peer.localDescription!.sdp
                );
            } catch (error) {
                if (
                    !cancelled &&
                    activeCallId === call.id
                ) {
                    closeActivePeer();

                    console.error(
                        "Failed to send offer:",
                        error
                    );
                }
            }
        });

        hub.on(
            "ReceiveOffer",
            async (callId: string, sdp: string) => {
                if (
                    cancelled ||
                    acceptedCallId !== callId ||
                    activeCallId !== null
                ) {
                    return;
                }

                activeCallId = callId;

                try {
                    const peer =
                        await initializePeerConnection();

                    await peer.setRemoteDescription({
                        type: "offer",
                        sdp
                    });

                    const answer = await peer.createAnswer();

                    await peer.setLocalDescription(answer);

                    await waitForIce(peer);

                    if (
                        cancelled ||
                        peerConnectionRef.current !== peer
                    ) {
                        return;
                    }

                    await hub.invoke(
                        "SendAnswer",
                        callId,
                        peer.localDescription!.sdp
                    );
                } catch (error) {
                    if (
                        !cancelled &&
                        activeCallId === callId
                    ) {
                        closeActivePeer();

                        console.error(
                            "Failed to send answer:",
                            error
                        );
                    }
                }
            }
        );

        hub.on(
            "ReceiveAnswer",
            async (callId: string, sdp: string) => {
                if (
                    cancelled ||
                    activeCallId !== callId
                ) {
                    return;
                }

                const peer = peerConnectionRef.current;

                if (!peer) return;

                try {
                    await peer.setRemoteDescription({
                        type: "answer",
                        sdp
                    });
                } catch (error) {
                    if (
                        !cancelled &&
                        peerConnectionRef.current === peer
                    ) {
                        closeActivePeer();

                        console.error(
                            "Failed to receive answer:",
                            error
                        );
                    }
                }
            }
        );

        hub.on("CallRejected", (call: DirectCallDto) => {
            if (cancelled) return;

            clearCall(call.id);

            console.log("Call rejected:", call);
        });

        hub.on("CallEnded", (call: DirectCallDto) => {
            if (cancelled) return;

            clearCall(call.id);

            console.log("Call ended:", call);
        });

        hub.onclose(() => {
            if (cancelled) return;

            closeActivePeer();

            acceptedCallId = null;
            outgoingCallId = null;

            setIncomingCall(null);
            setCurrentCall(null);
            setCallConnection(null);
        });

        const startPromise = hub.start()
            .then(() => {
                if (!cancelled) {
                    console.log("DirectCallHub connected");

                    setCallConnection(hub);
                }
            })
            .catch(error => {
                if (!cancelled) {
                    console.error(
                        "DirectCallHub connection failed:",
                        error
                    );
                }
            });

        return () => {
            cancelled = true;

            hub.off("IncomingCall");
            hub.off("CallStarted");
            hub.off("CallReady");
            hub.off("CallAccepted");
            hub.off("CallRejected");
            hub.off("CallEnded");
            hub.off("ReceiveOffer");
            hub.off("ReceiveAnswer");

            closeActivePeer();

            void startPromise
                .then(() => hub.stop())
                .catch(console.error);
        };
    }, [
        token,
        initializePeerConnection,
        closePeerConnection,
        peerConnectionRef
    ]);

    const handleAcceptCall = async () => {
        if (!callConnection || !incomingCall) return;

        if (
            callConnection.state !==
            signalR.HubConnectionState.Connected
        ) {
            return;
        }

        const callId = incomingCall.id;

        try {
            await acceptCall(callConnection, callId);

            setIncomingCall(current =>
                current?.id === callId ? null : current
            );
        } catch (error) {
            console.error("Failed to accept call:", error);
        }
    };

    const handleRejectCall = async () => {
        if (!callConnection || !incomingCall) return;

        if (
            callConnection.state !==
            signalR.HubConnectionState.Connected
        ) {
            return;
        }

        const callId = incomingCall.id;

        try {
            await rejectCall(callConnection, callId);

            setIncomingCall(current =>
                current?.id === callId ? null : current
            );
        } catch (error) {
            console.error("Failed to reject call:", error);
        }
    };

    const handleEndCall = async () => {
        if (!callConnection || !currentCall) return;

        if (
            callConnection.state !==
            signalR.HubConnectionState.Connected
        ) {
            return;
        }

        try {
            await endCall(
                callConnection,
                currentCall.id
            );
        } catch (error) {
            console.error("Failed to end call:", error);
        }
    };

    return {
        callConnection,
        incomingCall,
        currentCall,
        remoteStream,
        handleAcceptCall,
        handleRejectCall,
        handleEndCall
    };
}