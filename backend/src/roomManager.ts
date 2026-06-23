import WebSocket from 'ws';

export type RoomRole = 'caller' | 'callee';

export type RoomAssignmentMessage = {
  type: 'room-assigned';
  roomId: string;
  role: RoomRole;
};

type RoomPeerState = {
  roomId: string;
  role: RoomRole;
};

type RoomEntry = {
  caller: WebSocket;
  callee: WebSocket;
};

export class RoomManager {
  private readonly waitingQueue: WebSocket[] = [];

  private readonly rooms = new Map<string, RoomEntry>();

  private readonly peers = new Map<WebSocket, RoomPeerState>();

  public enqueuePeer(ws: WebSocket): RoomAssignmentMessage | null {
    const existingState = this.peers.get(ws);
    if (existingState) {
      return {
        type: 'room-assigned',
        roomId: existingState.roomId,
        role: existingState.role,
      };
    }

    if (this.waitingQueue.includes(ws)) {
      return null;
    }

    this.waitingQueue.push(ws);

    if (this.waitingQueue.length < 2) {
      return null;
    }

    const caller = this.waitingQueue.shift();
    const callee = this.waitingQueue.shift();

    if (!caller || !callee) {
      return null;
    }

    const roomId = crypto.randomUUID();
    this.rooms.set(roomId, { caller, callee });
    this.peers.set(caller, { roomId, role: 'caller' });
    this.peers.set(callee, { roomId, role: 'callee' });

    caller.send(JSON.stringify({ type: 'room-assigned', roomId, role: 'caller' }));
    callee.send(JSON.stringify({ type: 'room-assigned', roomId, role: 'callee' }));

    return null;
  }

  public removePeer(ws: WebSocket): RoomPeerState | null {
    const queueIndex = this.waitingQueue.indexOf(ws);
    if (queueIndex !== -1) {
      this.waitingQueue.splice(queueIndex, 1);
      return null;
    }

    const state = this.peers.get(ws);
    if (!state) {
      return null;
    }

    this.peers.delete(ws);
    const room = this.rooms.get(state.roomId);
    if (!room) {
      return state;
    }

    const partner = room.caller === ws ? room.callee : room.caller;
    this.rooms.delete(state.roomId);

    if (partner.readyState === WebSocket.OPEN) {
      this.peers.delete(partner);
      partner.send(JSON.stringify({ type: 'room-ended', roomId: state.roomId }));
      this.waitingQueue.push(partner);
      this.enqueuePeer(partner);
    }

    return state;
  }

  public relayToRoom(ws: WebSocket, payload: unknown): boolean {
    const state = this.peers.get(ws);
    if (!state) {
      return false;
    }

    const room = this.rooms.get(state.roomId);
    if (!room) {
      return false;
    }

    const target = room.caller === ws ? room.callee : room.caller;
    if (target.readyState !== WebSocket.OPEN) {
      return false;
    }

    target.send(JSON.stringify(payload));
    return true;
  }

  public getWaitingCount(): number {
    return this.waitingQueue.length;
  }
}

export const roomManager = new RoomManager();