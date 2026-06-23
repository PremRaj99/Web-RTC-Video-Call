import { useEffect, useRef, useState } from "react";
import { useMediaStream } from "./hooks/useMediaStream";
import { useWebRTC } from "./hooks/useWebRTC";
import peer from "./peer";
import { cn } from "./lib/utils";

import JoinScreen from "./components/JoinScreen";
import ControlBar from "./components/ControlBar";
import VideoGrid from "./components/VideoGrid";

export default function App() {
  const [isCallActive, setIsCallActive] = useState(false);
  const [isRemoteMuted, setIsRemoteMuted] = useState(false);
  const [remoteVolume, setRemoteVolume] = useState(1);

  const localVideoRef = useRef<HTMLVideoElement>(null!);

  const {
    localStream,
    isMicMuted,
    isVideoOff,
    toggleMic,
    toggleVideo,
    stopStream,
    devices,
    selectedAudioInput,
    selectedAudioOutput,
    selectedVideoInput,
    setSelectedAudioInput,
    setSelectedAudioOutput,
    setSelectedVideoInput,
  } = useMediaStream(isCallActive);

  const { isConnected, roomId, role, remoteVideoRef, resetConnection } = useWebRTC(isCallActive, localStream);

  // Attach local stream to video element
  useEffect(() => {
    if (!localStream || !localVideoRef.current) return;
    localVideoRef.current.srcObject = localStream;
    localVideoRef.current.style.transform = "scaleX(-1)";
    peer.addLocalStream(localStream);
  }, [localStream]);

  // Handle routing remote audio to the selected speaker/headset
  useEffect(() => {
    if (remoteVideoRef.current && selectedAudioOutput) {
      const videoEl = remoteVideoRef.current as any;
      if (typeof videoEl.setSinkId === "function") {
        videoEl.setSinkId(selectedAudioOutput).catch((e: any) => console.error("Error setting audio output:", e));
      } else {
        console.warn("Browser does not support output device selection.");
      }
    }
  }, [selectedAudioOutput, remoteVideoRef]);

  const handleStartCall = () => setIsCallActive(true);

  const handleEndCall = () => {
    setIsCallActive(false);
    stopStream();
    resetConnection();
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setRemoteVolume(vol);
    if (remoteVideoRef.current) remoteVideoRef.current.volume = vol;
  };

  const toggleRemoteMute = () => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = !isRemoteMuted;
      setIsRemoteMuted(!isRemoteMuted);
    }
  };

  if (!isCallActive) return <JoinScreen onStart={handleStartCall} />;

  return (
    <div className="box-border flex h-screen flex-col overflow-x-hidden bg-[#121212] p-0 text-gray-100 md:p-5">
      <div className="fixed left-2.5 top-2.5 z-10 md:left-5 md:top-5">
        <div className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-[13px] font-medium backdrop-blur-md">
          <span className={cn("h-2 w-2 rounded-full", isConnected ? (roomId ? "bg-emerald-500" : "bg-amber-500") : "bg-red-500")} />
          {isConnected ? (roomId ? `Room: ${roomId} (${role})` : "Waiting for a peer...") : "Connecting..."}
        </div>
      </div>

      <VideoGrid localVideoRef={localVideoRef} remoteVideoRef={remoteVideoRef} />

      <ControlBar
        isMicMuted={isMicMuted}
        isVideoOff={isVideoOff}
        isRemoteMuted={isRemoteMuted}
        remoteVolume={remoteVolume}
        toggleMic={toggleMic}
        toggleVideo={toggleVideo}
        toggleRemoteMute={toggleRemoteMute}
        handleVolumeChange={handleVolumeChange}
        handleEndCall={handleEndCall}
        devices={devices}
        selectedAudioInput={selectedAudioInput}
        selectedAudioOutput={selectedAudioOutput}
        selectedVideoInput={selectedVideoInput}
        setSelectedAudioInput={setSelectedAudioInput}
        setSelectedAudioOutput={setSelectedAudioOutput}
        setSelectedVideoInput={setSelectedVideoInput}
      />
    </div>
  );
}