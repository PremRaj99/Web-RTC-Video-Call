import React, { useEffect, useRef, useState } from "react";
import peer from "../peer";
import type { RoomRole, SignalMessage } from "../types/webrtc";

export function useWebRTC(isCallActive: boolean, localStream: MediaStream | null): {
    isConnected: boolean;
    roomId: string | null;
    role: RoomRole | null;
    remoteVideoRef: React.RefObject<HTMLVideoElement>;
    resetConnection: () => void;
} {
    const [socket, setSocket] = useState<WebSocket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [roomId, setRoomId] = useState<string | null>(null);
    const [role, setRole] = useState<RoomRole | null>(null);

    const remoteVideoRef = useRef<HTMLVideoElement>(null!);
    const hasStartedCallRef = useRef(false);
    const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
    const localStreamRef = useRef<MediaStream | null>(null);

    localStreamRef.current = localStream;

    const flushPendingCandidates = async () => {
        if (!peer.peer.remoteDescription) return;
        const pendingCandidates = pendingCandidatesRef.current.splice(0);
        for (const candidate of pendingCandidates) {
            await peer.addIceCandidate(candidate);
        }
    };

    useEffect(() => {
        if (!isCallActive) return;

        const ws = new WebSocket(import.meta.env.VITE_WEBSOCKET_URL || "ws://localhost:8080");

        const bindPeerEvents = () => {
            peer.peer.ontrack = (event) => {
                const [stream] = event.streams;
                if (remoteVideoRef.current) {
                    remoteVideoRef.current.srcObject = stream;
                    remoteVideoRef.current.style.transform = "scaleX(-1)";
                }
            };

            peer.peer.onicecandidate = (event) => {
                if (!event.candidate || ws.readyState !== WebSocket.OPEN) return;
                ws.send(JSON.stringify({ type: "ice-candidate", candidate: event.candidate.toJSON() }));
            };
        };

        ws.onopen = () => setIsConnected(true);
        ws.onclose = () => {
            setIsConnected(false);
            setSocket(null);
        };

        ws.onmessage = async (event) => {
            const message = JSON.parse(event.data) as SignalMessage;

            switch (message.type) {
                case "room-assigned":
                    peer.resetPeerConnection();
                    bindPeerEvents();
                    setRoomId(message.roomId);
                    setRole(message.role);
                    hasStartedCallRef.current = false;
                    if (localStreamRef.current) peer.addLocalStream(localStreamRef.current);
                    break;
                case "room-ended":
                    peer.resetPeerConnection();
                    bindPeerEvents();
                    setRoomId(null);
                    setRole(null);
                    hasStartedCallRef.current = false;
                    pendingCandidatesRef.current = [];
                    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
                    break;
                case "offer":
                    const answer = await peer.createAnswer(message.offer);
                    ws.send(JSON.stringify({ type: "answer", answer: answer.sdp }));
                    await flushPendingCandidates();
                    break;
                case "answer":
                    await peer.setRemoteDescription(message.answer);
                    await flushPendingCandidates();
                    break;
                case "ice-candidate":
                    if (peer.peer.remoteDescription) {
                        await peer.addIceCandidate(message.candidate);
                    } else {
                        pendingCandidatesRef.current.push(message.candidate);
                    }
                    break;
            }
        };

        setSocket(ws);
        bindPeerEvents();

        return () => ws.close();
    }, [isCallActive]);

    // Initiate call if caller
    useEffect(() => {
        if (hasStartedCallRef.current || !socket || !isConnected || role !== "caller" || !localStream || !roomId) return;

        hasStartedCallRef.current = true;
        const initiateCall = async () => {
            const offer = await peer.createOffer();
            socket.send(JSON.stringify({ type: "offer", offer: offer.sdp }));
        };

        void initiateCall();
    }, [isConnected, localStream, role, roomId, socket]);

    const resetConnection = () => {
        socket?.close();
        peer.resetPeerConnection();
        setRoomId(null);
        setRole(null);
    };

    return { isConnected, roomId, role, remoteVideoRef, resetConnection };
}