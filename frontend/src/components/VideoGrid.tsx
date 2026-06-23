import {
  type RefObject,
  useState,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "../lib/utils";

export default function VideoGrid({
  localVideoRef,
  remoteVideoRef,
}: {
  localVideoRef: RefObject<HTMLVideoElement>;
  remoteVideoRef: RefObject<HTMLVideoElement>;
}) {
  // Track which video is currently in the small PiP box. Default is local.
  const [isLocalSmall, setIsLocalSmall] = useState(true);

  // Dragging states
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const dragRef = useRef({
    isDragging: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    // Set capture so we continue to track the pointer even if it slides off the element slightly
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current.isDragging = true;
    dragRef.current.startX = e.clientX;
    dragRef.current.startY = e.clientY;
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.isDragging) return;

    const deltaX = e.clientX - dragRef.current.startX;
    const deltaY = e.clientY - dragRef.current.startY;

    // Apply a slight dampening (0.9) to make the drag feel smoother/"slower"
    let newX = dragRef.current.lastX + deltaX * 0.9;
    let newY = dragRef.current.lastY + deltaY * 0.9;

    // Basic boundaries to prevent the box from disappearing off-screen entirely
    // Adjust these values based on your exact layout needs
    newX = Math.max(-window.innerWidth + 130, Math.min(newX, 20));
    newY = Math.max(-window.innerHeight + 200, Math.min(newY, 120));

    setPosition({ x: newX, y: newY });
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.isDragging) return;
    dragRef.current.isDragging = false;
    dragRef.current.lastX = position.x;
    dragRef.current.lastY = position.y;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleSwap = () => {
    // If the user was dragging the box, don't trigger a swap
    const distanceMoved =
      Math.abs(position.x - dragRef.current.lastX) +
      Math.abs(position.y - dragRef.current.lastY);

    if (distanceMoved > 5) return;

    setIsLocalSmall((prev) => !prev);
  };

  // Pre-defined class strings to keep the JSX clean
  const mainVideoClasses =
    "absolute left-0 top-0 z-1 h-screen w-full overflow-hidden bg-[#1e1e1e] transition-all duration-300 md:relative md:h-[70vh] md:flex-1 md:rounded-2xl";

  const pipVideoClasses =
    "absolute bottom-30 right-5 z-10 h-40 w-28 touch-none cursor-pointer overflow-hidden rounded-xl border-2 border-white/20 bg-[#1e1e1e] shadow-lg transition-all duration-300 hover:scale-[1.02] active:scale-95 md:relative md:bottom-auto md:right-auto md:h-[70vh] md:flex-1 md:rounded-2xl md:border-none md:shadow-none md:pointer-events-none md:transform-none";

  return (
    <div className="relative block h-screen w-full overflow-hidden p-0 md:mx-auto md:flex md:h-auto md:max-w-300 md:flex-1 md:items-center md:justify-center md:gap-5 md:pb-25">
      {/* LOCAL VIDEO */}
      <div
        className={cn(isLocalSmall ? pipVideoClasses : mainVideoClasses)}
        style={
          isLocalSmall
            ? { transform: `translate(${position.x}px, ${position.y}px)` }
            : {}
        }
        onPointerDown={isLocalSmall ? handlePointerDown : undefined}
        onPointerMove={isLocalSmall ? handlePointerMove : undefined}
        onPointerUp={isLocalSmall ? handlePointerUp : undefined}
        onPointerCancel={isLocalSmall ? handlePointerUp : undefined}
        onClick={isLocalSmall ? handleSwap : undefined}
      >
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          className="h-full w-full object-cover"
        />
      </div>

      {/* REMOTE VIDEO */}
      <div
        className={cn(!isLocalSmall ? pipVideoClasses : mainVideoClasses)}
        style={
          !isLocalSmall
            ? { transform: `translate(${position.x}px, ${position.y}px)` }
            : {}
        }
        onPointerDown={!isLocalSmall ? handlePointerDown : undefined}
        onPointerMove={!isLocalSmall ? handlePointerMove : undefined}
        onPointerUp={!isLocalSmall ? handlePointerUp : undefined}
        onPointerCancel={!isLocalSmall ? handlePointerUp : undefined}
        onClick={!isLocalSmall ? handleSwap : undefined}
      >
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="h-full w-full object-cover"
        />
        {/* Only show "Waiting" text when the remote video is in the main view */}
        {!remoteVideoRef?.current?.srcObject && isLocalSmall && (
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-sm text-gray-400">
            Waiting for remote video...
          </div>
        )}
      </div>
    </div>
  );
}
