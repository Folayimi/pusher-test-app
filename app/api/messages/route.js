import { NextResponse } from 'next/server';
import Pusher from 'pusher';

const pusher = new Pusher({
  appId: process.env.NEXT_PUBLIC_PUSHER_APP_ID,
  key: process.env.NEXT_PUBLIC_PUSHER_KEY,
  secret: process.env.NEXT_PUBLIC_PUSHER_SECRET,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER,
  useTLS: true,
});

// In-memory message store (for testing only)
const messagesStore = new Map();

export async function POST(request) {
  try {
    const { conversationId, message, senderId, senderName, timestamp, type } = await request.json();
    
    console.log(`[${new Date().toLocaleTimeString()}] Received message POST:`, {
      conversationId,
      message: message?.substring(0, 50),
      senderId,
      senderName
    });
    
    // Create message object
    const newMessage = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      conversationId,
      message,
      senderId,
      senderName,
      timestamp: timestamp || new Date().toISOString(),
      status: 'sent',
      type: type || 'text',
    };
    
    // Store message (in-memory for testing)
    if (!messagesStore.has(conversationId)) {
      messagesStore.set(conversationId, []);
    }
    messagesStore.get(conversationId).push(newMessage);
    
    console.log(`[${new Date().toLocaleTimeString()}] Triggering Pusher event for conversation: ${conversationId}`);
    
    // Trigger Pusher event
    const triggerResult = await pusher.trigger(
      `private-conversation-${conversationId}`,
      'new-message',
      newMessage
    );
    
    console.log(`[${new Date().toLocaleTimeString()}] Pusher trigger result:`, triggerResult);
    
    return NextResponse.json({
      success: true,
      message: newMessage,
      pusherEventId: triggerResult?.event_id
    });
  } catch (error) {
    console.error('Error sending message:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get('conversationId');
  
  if (!conversationId) {
    return NextResponse.json({ error: 'Conversation ID required' }, { status: 400 });
  }
  
  const messages = messagesStore.get(conversationId) || [];
  return NextResponse.json({ messages });
}