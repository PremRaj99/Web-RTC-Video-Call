import { useState } from "react";
import { FaMicrophone, FaMicrophoneSlash, FaVideo, FaVideoSlash, FaCog } from "react-icons/fa";
import { IoCall, IoVolumeMute, IoVolumeHigh } from "react-icons/io5";
import { cn } from "../lib/utils";

interface ControlBarProps {
  isMicMuted: boolean;
  isVideoOff: boolean;
  isRemoteMuted: boolean;
  remoteVolume: number;
  toggleMic: () => void;
  toggleVideo: () => void;
  toggleRemoteMute: () => void;
  handleVolumeChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleEndCall: () => void;
  // Device Props
  devices: MediaDeviceInfo[];
  selectedAudioInput: string;
  selectedAudioOutput: string;
  selectedVideoInput: string;
  setSelectedAudioInput: (id: string) => void;
  setSelectedAudioOutput: (id: string) => void;
  setSelectedVideoInput: (id: string) => void;
}

export default function ControlBar(props: ControlBarProps) {
  const [showSettings, setShowSettings] = useState(false);

  const audioInputs = props.devices.filter((d) => d.kind === "audioinput");
  const audioOutputs = props.devices.filter((d) => d.kind === "audiooutput");
  const videoInputs = props.devices.filter((d) => d.kind === "videoinput");

  return (
    <div className="pointer-events-none fixed bottom-5 left-0 z-100 flex w-full flex-col items-center justify-center gap-4 md:bottom-8">
      
      {/* Device Selection Popover */}
      {showSettings && (
        <div className="pointer-events-auto flex w-[92%] max-w-sm flex-col gap-3 rounded-2xl border border-white/10 bg-[#1e1e1e]/90 p-4 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-2xl md:w-[350px]">
          <h3 className="text-sm font-semibold text-gray-300">Device Settings</h3>
          
          <label className="flex flex-col gap-1 text-xs text-gray-400">
            Microphone
            <select
              value={props.selectedAudioInput}
              onChange={(e) => props.setSelectedAudioInput(e.target.value)}
              className="rounded-lg bg-black/50 p-2 text-sm text-white outline-none"
            >
              {audioInputs.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Microphone ${audioInputs.indexOf(device) + 1}`}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs text-gray-400">
            Camera
            <select
              value={props.selectedVideoInput}
              onChange={(e) => props.setSelectedVideoInput(e.target.value)}
              className="rounded-lg bg-black/50 p-2 text-sm text-white outline-none"
            >
              {videoInputs.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Camera ${videoInputs.indexOf(device) + 1}`}
                </option>
              ))}
            </select>
          </label>

          {/* Note: iOS Safari sometimes does not expose audiooutput devices */}
          {audioOutputs.length > 0 && (
            <label className="flex flex-col gap-1 text-xs text-gray-400">
              Speaker
              <select
                value={props.selectedAudioOutput}
                onChange={(e) => props.setSelectedAudioOutput(e.target.value)}
                className="rounded-lg bg-black/50 p-2 text-sm text-white outline-none"
              >
                {audioOutputs.map((device) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label || `Speaker ${audioOutputs.indexOf(device) + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      {/* Main Control Bar */}
      <div className="pointer-events-auto flex w-[92%] max-w-sm items-center justify-between gap-2 rounded-full border border-white/10 bg-[#1e1e1e]/80 px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-2xl md:w-auto md:max-w-none md:justify-center md:gap-4 md:px-6 md:py-3">
        
        {/* Settings Toggle */}
        <button
          onClick={() => setShowSettings(!showSettings)}
          className={cn(
            "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-none text-white md:h-12 md:w-12",
            showSettings ? "bg-blue-500" : "bg-white/10 hover:bg-white/20"
          )}
        >
          <FaCog />
        </button>

        <div className="hidden h-6 w-px bg-white/10 md:block"></div>

        <button
          onClick={props.toggleMic}
          className={cn(
            "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-none text-white md:h-12 md:w-12",
            props.isMicMuted ? "bg-red-500" : "bg-white/10"
          )}
        >
          {props.isMicMuted ? <FaMicrophoneSlash /> : <FaMicrophone />}
        </button>

        <button
          onClick={props.toggleVideo}
          className={cn(
            "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-none text-white md:h-12 md:w-12",
            props.isVideoOff ? "bg-red-500" : "bg-white/10"
          )}
        >
          {props.isVideoOff ? <FaVideoSlash /> : <FaVideo />}
        </button>

        <div className="hidden h-6 w-px bg-white/10 md:block"></div>

        <div className="flex shrink-0 items-center justify-center gap-1 md:gap-2">
          <button
            onClick={props.toggleRemoteMute}
            className={cn(
              "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full md:h-12 md:w-12",
              props.isRemoteMuted ? "text-red-500" : "text-white hover:bg-white/10"
            )}
          >
            {props.isRemoteMuted ? <IoVolumeMute size={20} /> : <IoVolumeHigh size={20} />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={props.remoteVolume}
            onChange={props.handleVolumeChange}
            disabled={props.isRemoteMuted}
            className={cn(
              "w-12 cursor-pointer accent-blue-500 md:w-20",
              props.isRemoteMuted && "opacity-50"
            )}
          />
        </div>

        <div className="hidden h-6 w-px bg-white/10 md:block"></div>

        <button
          onClick={props.handleEndCall}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-red-500 text-white hover:bg-red-600 md:h-12 md:w-12"
        >
          <IoCall />
        </button>
      </div>
    </div>
  );
}