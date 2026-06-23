export default function JoinScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex h-screen items-center justify-center bg-[#121212] p-5 text-gray-100">
      <div className="w-full max-w-100 rounded-3xl bg-[#1e1e1e] p-10 text-center shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
        <h1 className="mb-2 text-2xl font-bold">WebRTC Video Call</h1>
        <p className="mb-8 text-[15px] text-gray-400">Connect with high-quality video and audio.</p>
        <button
          onClick={onStart}
          className="w-full cursor-pointer rounded-full bg-blue-500 px-8 py-3.5 text-base font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-600"
        >
          Join Room
        </button>
      </div>
    </div>
  );
}