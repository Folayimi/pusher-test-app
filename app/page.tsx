'use client';

import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-800 mb-4">
            🚀 Pusher Real-Time Test
          </h1>
          <p className="text-xl text-gray-600">
            Test real-time messaging across multiple windows
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <Link href="/test/window-a">
            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition cursor-pointer">
              <div className="text-4xl mb-3">👩</div>
              <h2 className="text-2xl font-semibold mb-2">Window A</h2>
              <p className="text-gray-600">User: Alice</p>
              <p className="text-sm text-blue-500 mt-4">Click to open →</p>
            </div>
          </Link>
          
          <Link href="/test/window-b">
            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition cursor-pointer">
              <div className="text-4xl mb-3">👨</div>
              <h2 className="text-2xl font-semibold mb-2">Window B</h2>
              <p className="text-gray-600">User: Bob</p>
              <p className="text-sm text-blue-500 mt-4">Click to open →</p>
            </div>
          </Link>
          
          <Link href="/test/window-c">
            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition cursor-pointer">
              <div className="text-4xl mb-3">🧑</div>
              <h2 className="text-2xl font-semibold mb-2">Window C</h2>
              <p className="text-gray-600">User: Charlie</p>
              <p className="text-sm text-blue-500 mt-4">Click to open →</p>
            </div>
          </Link>
        </div>
        
        <div className="mt-12 bg-white rounded-xl shadow-lg p-6 max-w-2xl mx-auto">
          <h3 className="text-lg font-semibold mb-3">📋 Test Instructions</h3>
          <ul className="space-y-2 text-gray-600">
            <li>1. Open all three windows (A, B, C) in separate tabs/windows</li>
            <li>2. Watch the connection status turn green when connected</li>
            <li>3. Send a message from any window</li>
            <li>4. Watch messages appear instantly in ALL other windows</li>
            <li>5. Check the debug panel (bottom right) for real-time logs</li>
            <li>6. Try editing/deleting messages to see updates sync</li>
            <li>7. Watch typing indicators appear when someone is typing</li>
          </ul>
          
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">
              💡 <strong>Pro Tip:</strong> Open Developer Console (F12) to see detailed Pusher logs and WebSocket traffic in the Network tab → WS section.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}