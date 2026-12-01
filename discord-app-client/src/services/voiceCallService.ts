// const peerConnection = new RTCPeerConnection({
//     iceServers: [
//         { urls: "stun:stun.l.google.com:19302" }
//     ]
// });

// const stream = await navigator.mediaDevices.getUserMedia({
//     audio: true,
//     video: false
// });

// stream.getTracks().forEach(track => {
//     peerConnection.addTrack(track, stream);
// });

// const offer = await peerConnection.createOffer();

// await peerConnection.setLocalDescription(offer);

// await hub.invoke("SendOffer", receiverId, offer);