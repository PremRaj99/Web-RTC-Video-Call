class PeerService {
    public peer: RTCPeerConnection;

    private readonly rtcConfig: RTCConfiguration;

    constructor() {
        this.rtcConfig = {
            iceServers: [{
                urls: [
                    "stun:stun.l.google.com:19302",
                    "stun:global.stun.twilio.com:3478",
                ]
            }],
        };

        this.peer = new RTCPeerConnection(this.rtcConfig);
    }

    public resetPeerConnection(): void {
        this.peer.close();
        this.peer = new RTCPeerConnection(this.rtcConfig);
    }

    public async createOffer(): Promise<RTCSessionDescriptionInit> {
        const offer = await this.peer.createOffer();
        await this.peer.setLocalDescription(offer);
        return offer;
    }

    public async createAnswer(offerSdp: string): Promise<RTCSessionDescriptionInit> {
        await this.peer.setRemoteDescription({ type: 'offer', sdp: offerSdp });
        const answer = await this.peer.createAnswer();
        await this.peer.setLocalDescription(answer);
        return answer;
    }

    public async setRemoteDescription(answer: string): Promise<void> {
        await this.peer.setRemoteDescription({ type: 'answer', sdp: answer });
    }

    public async addIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
        await this.peer.addIceCandidate(candidate);
    }

    public addLocalStream(stream: MediaStream): void {
        const existingSenders = this.peer.getSenders();
        stream.getTracks().forEach(track => {
            const senderExists = existingSenders.some(s => s.track === track);
            if (!senderExists) {
                this.peer.addTrack(track, stream);
            }
        });
    }
}

export default new PeerService();