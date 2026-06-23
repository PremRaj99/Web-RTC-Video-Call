import { useState, useEffect, useCallback } from "react";

export function useMediaStream(isCallActive: boolean) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  // Device lists
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  
  // Selected device IDs
  const [selectedAudioInput, setSelectedAudioInput] = useState<string>("");
  const [selectedAudioOutput, setSelectedAudioOutput] = useState<string>("");
  const [selectedVideoInput, setSelectedVideoInput] = useState<string>("");

  const getDevices = useCallback(async () => {
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      setDevices(allDevices);
      
      // Auto-select defaults if not set
      if (!selectedAudioInput) {
        const defaultAudio = allDevices.find((d) => d.kind === "audioinput");
        if (defaultAudio) setSelectedAudioInput(defaultAudio.deviceId);
      }
      if (!selectedVideoInput) {
        const defaultVideo = allDevices.find((d) => d.kind === "videoinput");
        if (defaultVideo) setSelectedVideoInput(defaultVideo.deviceId);
      }
      if (!selectedAudioOutput) {
        const defaultAudioOut = allDevices.find((d) => d.kind === "audiooutput");
        if (defaultAudioOut) setSelectedAudioOutput(defaultAudioOut.deviceId);
      }
    } catch (error) {
      console.error("Error fetching devices", error);
    }
  }, [selectedAudioInput, selectedAudioOutput, selectedVideoInput]);

  // Listen for hardware changes (e.g., plugging in headphones)
  useEffect(() => {
    navigator.mediaDevices.addEventListener("devicechange", getDevices);
    return () => navigator.mediaDevices.removeEventListener("devicechange", getDevices);
  }, [getDevices]);

  // Initialize or re-initialize stream when devices change
  useEffect(() => {
    if (!isCallActive) return;
    let mounted = true;

    const constraints: MediaStreamConstraints = {
      audio: selectedAudioInput ? { deviceId: { exact: selectedAudioInput } } : true,
      video: selectedVideoInput ? { deviceId: { exact: selectedVideoInput } } : true,
    };

    navigator.mediaDevices
      .getUserMedia(constraints)
      .then((stream) => {
        if (!mounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        // Maintain mute states on the new stream
        stream.getAudioTracks().forEach((track) => (track.enabled = !isMicMuted));
        stream.getVideoTracks().forEach((track) => (track.enabled = !isVideoOff));

        setLocalStream((prevStream) => {
          // Clean up the old stream before replacing it
          if (prevStream) prevStream.getTracks().forEach((t) => t.stop());
          return stream;
        });
        
        // Fetch devices again to get real labels (labels are often hidden until permissions are granted)
        getDevices();
      })
      .catch((error) => console.error("Error accessing media devices.", error));

    return () => {
      mounted = false;
    };
  }, [isCallActive, selectedAudioInput, selectedVideoInput]); // Re-run when input devices change

  const toggleMic = useCallback(() => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsMicMuted((prev) => !prev);
    }
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsVideoOff((prev) => !prev);
    }
  }, [localStream]);

  const stopStream = useCallback(() => {
    localStream?.getTracks().forEach((track) => track.stop());
    setLocalStream(null);
  }, [localStream]);

  return {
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
  };
}