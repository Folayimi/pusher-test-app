'use client';

import { useState, useEffect } from 'react';

export default function DebugPanel({ conversationId, isConnected, isSubscribed }) {
  const [events, setEvents] = useState([]);
  const [isExpanded, setIsExpanded] = useState(false);
  
  useEffect(() => {
    const originalConsoleLog = console.log;
    console.log = (...args) => {
      if (args[0]?.includes('Pusher') || args[0]?.includes('message') || args[0]?.includes('client')) {
        setEvents(prev => [...prev.slice(-9), {
          time: new Date(),
          message: args.join(' ')
        }]);
      }
      originalConsoleLog.apply(console, args);
    };
    
    return () => {
      console.log = originalConsoleLog;
    };
  }, []);
  
  return (
    <div className="fixed top-10 right-4 z-50">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="bg-gray-800 text-white px-3 py-1 rounded-lg text-xs font-mono hover:bg-gray-700"
      >
        🐛 Debug {isExpanded ? '▼' : '▲'}
      </button>
      
      {isExpanded && (
        <div className="absolute bottom-8 right-0 w-96 bg-black text-green-400 rounded-lg shadow-lg p-3 font-mono text-xs">
          <div className="mb-2 pb-2 border-b border-gray-700">
            <div>🔌 Connection: {isConnected ? '🟢 Connected' : '🔴 Disconnected'}</div>
            <div>📡 Subscription: {isSubscribed ? '✅ Subscribed' : '⏳ Pending'}</div>
            <div>📡 Channel: private-conversation-{conversationId}</div>
            <div>📊 Events logged: {events.length}</div>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {events.slice().reverse().map((event, i) => (
              <div key={i} className="mb-1 border-b border-gray-700 pb-1">
                <span className="text-gray-500">{event.time.toLocaleTimeString()}</span>
                {' '}
                <span className="text-green-300 break-words">{event.message.slice(0, 100)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}