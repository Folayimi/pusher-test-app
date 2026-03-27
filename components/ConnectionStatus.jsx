'use client';

export default function ConnectionStatus({ isConnected, socketId }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
      <span className="text-sm text-gray-600">
        {isConnected ? 'Connected' : 'Disconnected'}
      </span>
      {socketId && (
        <span className="text-xs text-gray-400 font-mono">
          ID: {socketId.slice(-6)}
        </span>
      )}
    </div>
  );
}