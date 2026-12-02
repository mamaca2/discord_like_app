import { useEffect, useState } from "react";
import * as signalR from "@microsoft/signalr";

import {
    createDirectCallConnection,
    acceptCall,
    rejectCall,
    endCall
} from "../../services/directCallService";

import type { DirectCallDto } from "../../types/call";

import { useWebRTC, waitForIce } from "./useWebRTC";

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
            console.log("IncomingCall received:", call);

            if (cancelled) return;

            setIncomingCall(call);
        });

        hub.on("CallStarted", (call: DirectCallDto) => {
            console.log("CallStarted received:", call);

            if (cancelled) return;

            outgoingCallId = call.id;

            setCurrentCall(call);
        });

        hub.on("CallReady", (call: DirectCallDto) => {
            console.log("CallReady received:", call);

            if (cancelled) return;

            acceptedCallId = call.id;

            setCurrentCall(call);

            setIncomingCall(current =>
                current?.id === call.id ? null : current
            );

            console.log("Receiver ready:", acceptedCallId);
        });

        hub.on("CallAccepted", async (call: DirectCallDto) => {
            console.log("CallAccepted received:", call);

            if (
                cancelled ||
                outgoingCallId !== call.id ||
                activeCallId !== null
            ) {
                console.warn("CallAccepted ignored:", {
                    cancelled,
                    outgoingCallId,
                    activeCallId,
                    receivedCallId: call.id
                });

                return;
            }

            acceptedCallId = call.id;
            activeCallId = call.id;

            setCurrentCall(call);

            try {
                const peer = await initializePeerConnection();

                console.log("Creating SDP offer...");

                const offer = await peer.createOffer();

                await peer.setLocalDescription(offer);

                console.log("Local offer description set");

                await waitForIce(peer);

                if (
                    cancelled ||
                    peerConnectionRef.current !== peer
                ) {
                    return;
                }

                const sdp = peer.localDescription!.sdp;

                console.log(
                    "Offer candidate count:",
                    sdp.match(/^a=candidate:/gm)?.length ?? 0
                );

                console.log("Sending SDP offer...");

                await hub.invoke(
                    "SendOffer",
                    call.id,
                    sdp
                );

                console.log("SDP offer sent successfully");
            } catch (error) {
                if (!cancelled && activeCallId === call.id) {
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
                console.log("ReceiveOffer:", callId);

                if (
                    cancelled ||
                    acceptedCallId !== callId ||
                    activeCallId !== null
                ) {
                    console.warn("ReceiveOffer ignored:", {
                        cancelled,
                        acceptedCallId,
                        activeCallId,
                        receivedCallId: callId
                    });

                    return;
                }

                activeCallId = callId;

                try {
                    const peer =
                        await initializePeerConnection();

                    console.log(
                        "Received offer candidate count:",
                        sdp.match(/^a=candidate:/gm)?.length ?? 0
                    );

                    await peer.setRemoteDescription({
                        type: "offer",
                        sdp
                    });

                    console.log("Remote offer description set");
                    console.log("Creating SDP answer...");

                    const answer = await peer.createAnswer();

                    await peer.setLocalDescription(answer);

                    console.log("Local answer description set");

                    await waitForIce(peer);

                    if (
                        cancelled ||
                        peerConnectionRef.current !== peer
                    ) {
                        return;
                    }

                    const answerSdp =
                        peer.localDescription!.sdp;

                    console.log(
                        "Answer candidate count:",
                        answerSdp.match(/^a=candidate:/gm)?.length ?? 0
                    );

                    console.log("Sending SDP answer...");

                    await hub.invoke(
                        "SendAnswer",
                        callId,
                        answerSdp
                    );

                    console.log("SDP answer sent successfully");
                } catch (error) {
                    if (!cancelled && activeCallId === callId) {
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
                console.log("ReceiveAnswer:", callId);

                if (cancelled || activeCallId !== callId) {
                    console.warn("ReceiveAnswer ignored:", {
                        cancelled,
                        activeCallId,
                        receivedCallId: callId
                    });

                    return;
                }

                const peer = peerConnectionRef.current;

                if (!peer) {
                    console.error("Peer connection not found");
                    return;
                }

                try {
                    console.log(
                        "Received answer candidate count:",
                        sdp.match(/^a=candidate:/gm)?.length ?? 0
                    );

                    await peer.setRemoteDescription({
                        type: "answer",
                        sdp
                    });

                    console.log(
                        "Remote answer description set"
                    );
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

            console.log("Call rejected:", call);

            clearCall(call.id);
        });

        hub.on("CallEnded", (call: DirectCallDto) => {
            if (cancelled) return;

            console.log("Call ended:", call);

            clearCall(call.id);
        });

        hub.onclose(error => {
            if (cancelled) return;

            console.log("DirectCallHub disconnected:", error);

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
            console.log("Accepting call:", callId);

            await acceptCall(callConnection, callId);

            console.log("AcceptCall completed");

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
            console.log("Ending call:", currentCall.id);

            await endCall(callConnection, currentCall.id);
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