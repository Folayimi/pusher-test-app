'use client';

import { useState, useEffect, useRef } from 'react';
import { usePusher } from '@/hooks/usePusher';
import MessageBubble from './MessageBubble';
import ConnectionStatus from './ConnectionStatus';
import DebugPanel from './DebugPanel';
import { Toaster, toast } from 'react-hot-toast';

export default function ChatInterface({ windowId, userId, userName, conversationId = 'test-conversation-1' }) {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  
  const {
    isConnected,
    isSubscribed, // Add this
    newMessage,
    typingUsers,
    onlineUsers,
    sendMessage,
    sendTyping,
    socketId
  } = usePusher(conversationId, userId, userName);
  
  // Load existing messages
  useEffect(() => {
    fetch(`/api/messages?conversationId=${conversationId}`)
      .then(res => res.json())
      .then(data => {
        if (data.messages) {
          setMessages(data.messages);
        }
      });
  }, [conversationId]);
  
  // Handle incoming real-time messages
  useEffect(() => {
    if (newMessage) {
      console.log(`[Window ${windowId}] Received new message:`, newMessage);
      
      if (newMessage.type === 'delete') {
        setMessages(prev => prev.filter(msg => msg.id !== newMessage.id));
        toast.success('Message deleted');
      } else if (newMessage.type === 'update') {
        setMessages(prev => prev.map(msg => msg.id === newMessage.id ? newMessage : msg));
        toast.success('Message updated');
      } else {
        setMessages(prev => {
          if (prev.some(msg => msg.id === newMessage.id)) {
            return prev;
          }
          return [...prev, newMessage];
        });
        
        if (newMessage.senderId !== userId) {
          toast(`${newMessage.senderName}: ${newMessage.message}`, {
            icon: '💬',
            duration: 3000,
          });
        }
      }
    }
  }, [newMessage, userId, windowId]);
  
  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  // FIXED: Handle typing indicator with subscription check
  const handleTyping = () => {  
    if (!isSubscribed) {
      console.log('Not subscribed yet, skipping typing indicator');
      return;
    }
    
    if (!isTyping) {
      setIsTyping(true);
      sendTyping(true);
    }
    
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      sendTyping(false);
    }, 2000);
  };
  
  // Send message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!inputMessage.trim()) return;
    
    const optimisticMessage = {
      id: `temp-${Date.now()}`,
      message: inputMessage,
      senderId: userId,
      senderName: userName,
      timestamp: new Date().toISOString(),
      status: 'sending',
    };
    
    setMessages(prev => [...prev, optimisticMessage]);
    setInputMessage('');
    
    try {
      const result = await sendMessage({
        conversationId,
        message: inputMessage,
        senderId: userId,
        senderName: userName,
      });
      
      if (result.success) {
        setMessages(prev =>
          prev.map(msg =>
            msg.id === optimisticMessage.id ? result.message : msg
          )
        );
        toast.success('Message sent!');
      } else {
        setMessages(prev =>
          prev.map(msg =>
            msg.id === optimisticMessage.id
              ? { ...msg, status: 'error' }
              : msg
          )
        );
        toast.error('Failed to send message');
      }
    } catch (error) {
      setMessages(prev =>
        prev.map(msg =>
          msg.id === optimisticMessage.id
            ? { ...msg, status: 'error' }
            : msg
        )
      );
      toast.error('Network error');
    }
    
    sendTyping(false);
    setIsTyping(false);
  };
  
  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">
              🧪 Test Window {windowId}
            </h1>
            <p className="text-sm text-gray-500">
              User: {userName} (ID: {userId})
            </p>
            {/* Show subscription status */}
            <p className="text-xs text-gray-400">
              Channel: {isSubscribed ? '✅ Subscribed' : '⏳ Subscribing...'}
            </p>
          </div>
          <ConnectionStatus isConnected={isConnected} socketId={socketId} />
        </div>
        
        {/* Online Users */}
        {onlineUsers.length > 0 && (
          <div className="mt-2 flex gap-2 flex-wrap">
            <span className="text-xs text-gray-500">Online:</span>
            {onlineUsers.map(user => (
              <span key={user.userId} className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                🟢 {user.userName}
              </span>
            ))}
          </div>
        )}
      </div>
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="max-w-4xl mx-auto">
          {messages.length === 0 && (
            <div className="text-center text-gray-400 mt-20">
              No messages yet. Start the conversation!
            </div>
          )}
          
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isOwnMessage={message.senderId === userId}
              onDelete={() => {}} // Add delete handler if needed
            />
          ))}
          
          {/* Typing Indicator */}
          {typingUsers.length > 0 && (
            <div className="flex justify-start mb-2">
              <div className="bg-gray-100 px-4 py-2 rounded-lg rounded-bl-none">
                <div className="flex gap-1">
                  <span className="text-sm text-gray-500">
                    {typingUsers.map(id => {
                      const user = onlineUsers.find(u => u.userId === id);
                      return user?.userName;
                    }).filter(Boolean).join(', ')}
                  </span>
                  <span className="text-gray-400">is typing</span>
                  <span className="animate-pulse-slow">...</span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>
      
      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 px-6 py-4">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyUp={handleTyping}
              placeholder={isSubscribed ? "Type a message..." : "Connecting to channel..."}
              disabled={!isSubscribed}
              className="flex-1 px-4 py-2 text-black border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
            />
            <button
              type="submit"
              disabled={!isSubscribed || !inputMessage.trim()}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Send
            </button>
          </form>
          <div className="text-xs text-gray-400 mt-2">
            💡 Tip: Open this page in multiple windows/tabs to test real-time messaging
          </div>
        </div>
      </div>
      
      {/* Debug Panel */}
      <DebugPanel 
        conversationId={conversationId} 
        isConnected={isConnected}
        isSubscribed={isSubscribed} // Pass this
      />
    </div>
  );
}