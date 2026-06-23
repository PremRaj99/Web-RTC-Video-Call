export type RoomRole = "caller" | "callee";

export type SignalMessage =
  | { type: "room-assigned"; roomId: string; role: RoomRole }
  | { type: "room-ended"; roomId: string }
  | { type: "offer"; offer: string }
  | { type: "answer"; answer: string }
  | { type: "ice-candidate"; candidate: RTCIceCandidateInit };