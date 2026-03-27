import { useEffect, useState, useRef } from 'react';
import Pusher from 'pusher-js';

export function usePusher(conversationId, userId, userName) {
  const [isConnected, setIsConnected] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false); // Add this
  const [newMessage, setNewMessage] = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const pusherRef = useRef(null);
  const channelRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (!conversationId) return;

    console.log(`[${new Date().toLocaleTimeString()}] Initializing Pusher for conversation: ${conversationId}`);

    // Initialize Pusher client
    const pusherClient = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER,
      authEndpoint: '/api/pusher/auth',
      auth: {
        headers: {
          'Content-Type': 'application/json',
        },
      },
    });

    pusherRef.current = pusherClient;

    // Connection events
    pusherClient.connection.bind('connected', () => {
      console.log(`[${new Date().toLocaleTimeString()}] ✅ Pusher connected`);
      console.log(`Socket ID: ${pusherClient.connection.socket_id}`);
      setIsConnected(true);
    });

    pusherClient.connection.bind('disconnected', () => {
      console.log(`[${new Date().toLocaleTimeString()}] ❌ Pusher disconnected`);
      setIsConnected(false);
      setIsSubscribed(false); // Reset subscription status
    });

    pusherClient.connection.bind('error', (error) => {
      console.error(`[${new Date().toLocaleTimeString()}] 🔴 Pusher error:`, error);
    });

    // Subscribe to conversation channel
    const channelName = `private-conversation-${conversationId}`;
    const channel = pusherClient.subscribe(channelName);
    channelRef.current = channel;

    // Channel subscription success - CRITICAL FIX
    channel.bind('pusher:subscription_succeeded', () => {
      console.log(`[${new Date().toLocaleTimeString()}] ✅ Subscribed to channel: ${channelName}`);
      setIsSubscribed(true); // Mark as subscribed
      
      // Only trigger presence events AFTER subscription is confirmed
      if (userId && userName) {
        // Small delay to ensure everything is ready
        setTimeout(() => {
          if (channelRef.current && isSubscribed) {
            try {
              channelRef.current.trigger('client-user-online', {
                userId,
                userName,
                timestamp: new Date().toISOString()
              });
              console.log(`[${new Date().toLocaleTimeString()}] ✅ Sent online presence event`);
            } catch (error) {
              console.error('Failed to send online event:', error);
            }
          }
        }, 100);
      }
    });

    channel.bind('pusher:subscription_error', (error) => {
      console.error(`[${new Date().toLocaleTimeString()}] ❌ Subscription error:`, error);
      setIsSubscribed(false);
    });

    // Message events
    channel.bind('new-message', (message) => {
      console.log(`[${new Date().toLocaleTimeString()}] 📨 New message received:`, message);
      setNewMessage(message);
    });

    channel.bind('message-updated', (updatedMessage) => {
      console.log(`[${new Date().toLocaleTimeString()}] ✏️ Message updated:`, updatedMessage);
      setNewMessage({ ...updatedMessage, type: 'update' });
    });

    channel.bind('message-deleted', (deletedMessage) => {
      console.log(`[${new Date().toLocaleTimeString()}] 🗑️ Message deleted:`, deletedMessage);
      setNewMessage({ ...deletedMessage, type: 'delete' });
    });

    // Typing events
    channel.bind('client-typing-start', (data) => {
      console.log(`[${new Date().toLocaleTimeString()}] ⌨️ ${data.userName} is typing...`);
      setTypingUsers(prev => {
        if (!prev.includes(data.userId)) {
          return [...prev, data.userId];
        }
        return prev;
      });
      
      // Auto-remove after 3 seconds
      setTimeout(() => {
        setTypingUsers(prev => prev.filter(id => id !== data.userId));
      }, 3000);
    });

    channel.bind('client-typing-stop', (data) => {
      setTypingUsers(prev => prev.filter(id => id !== data.userId));
    });

    // Online users tracking
    channel.bind('client-user-online', (data) => {
      console.log(`[${new Date().toLocaleTimeString()}] 👤 ${data.userName} came online`);
      setOnlineUsers(prev => {
        if (!prev.some(u => u.userId === data.userId)) {
          return [...prev, { userId: data.userId, userName: data.userName }];
        }
        return prev;
      });
    });

    channel.bind('client-user-offline', (data) => {
      console.log(`[${new Date().toLocaleTimeString()}] 👋 ${data.userName} went offline`);
      setOnlineUsers(prev => prev.filter(u => u.userId !== data.userId));
    });

    // Cleanup
    return () => {
      console.log(`[${new Date().toLocaleTimeString()}] Cleaning up Pusher connection`);
      setIsSubscribed(false);
      
      if (channelRef.current) {
        // Send offline event before disconnecting
        if (userId && userName && isSubscribed) {
          try {
            channelRef.current.trigger('client-user-offline', {
              userId,
              userName,
              timestamp: new Date().toISOString()
            });
          } catch (error) {
            console.error('Failed to send offline event:', error);
          }
        }
        
        channelRef.current.unbind_all();
        channelRef.current.unsubscribe();
      }
      
      if (pusherRef.current) {
        pusherRef.current.disconnect();
      }
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [conversationId, userId, userName]); // Removed isSubscribed from deps

  // Function to send messages via API
  const sendMessage = async (messageData) => {
    try {
      console.log(`[${new Date().toLocaleTimeString()}] 📤 Sending message:`, messageData);
      
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messageData),
      });
      
      const result = await response.json();
      console.log(`[${new Date().toLocaleTimeString()}] ✅ Message sent response:`, result);
      return result;
    } catch (error) {
      console.error(`[${new Date().toLocaleTimeString()}] ❌ Error sending message:`, error);
      throw error;
    }
  };

  // FIXED: Function to send typing indicator with subscription check
  const sendTyping = (isTyping) => {
    // CRITICAL: Check if channel exists AND subscription is confirmed
    if (channelRef.current && isSubscribed && isConnected) {
      try {
        const event = isTyping ? 'client-typing-start' : 'client-typing-stop';
        channelRef.current.trigger(event, {
          userId,
          userName,
          timestamp: new Date().toISOString()
        });
        console.log(`[${new Date().toLocaleTimeString()}] ${isTyping ? 'Started' : 'Stopped'} typing indicator`);
      } catch (error) {
        console.error('Failed to send typing event:', error);
      }
    } else {
      // Don't log this as error - it's expected during initial connection
      if (isConnected && !isSubscribed) {
        console.log(`[${new Date().toLocaleTimeString()}] Waiting for channel subscription to send typing...`);
      }
    }
  };

  // Function to check if channel is ready for client events
  const isReadyForClientEvents = () => {
    return isConnected && isSubscribed && channelRef.current !== null;
  };

  return {
    isConnected,
    isSubscribed, // Export this for debugging
    newMessage,
    typingUsers,
    onlineUsers,
    sendMessage,
    sendTyping,
    isReadyForClientEvents,
    socketId: pusherRef.current?.connection?.socket_id,
  };
}