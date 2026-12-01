import * as signalR from "@microsoft/signalr";
import type { DirectCallDto } from "../types/call";

export function createDirectCallConnection(token: string) {
    return new signalR.HubConnectionBuilder()
        .withUrl("/hubs/direct-calls", {
            accessTokenFactory: () => token
        })
        .withAutomaticReconnect()
        .build();
}

export async function startCall(
    connection: signalR.HubConnection,
    receiverId: string,
    isVideo: boolean
): Promise<DirectCallDto> {
    return await connection.invoke<DirectCallDto>(
        "StartCall",
        receiverId,
        isVideo
    );
}

export async function acceptCall(
    connection: signalR.HubConnection,
    callId: string
): Promise<void> {
    await connection.invoke("AcceptCall", callId);
}

export async function rejectCall(
    connection: signalR.HubConnection,
    callId: string
): Promise<void> {
    await connection.invoke("RejectCall", callId);
}

export async function endCall(
    connection: signalR.HubConnection,
    callId: string
): Promise<void> {
    await connection.invoke("EndCall", callId);
}
