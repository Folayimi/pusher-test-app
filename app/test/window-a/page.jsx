import ChatInterface from '@/components/ChatInterface';

export default function WindowA() {
  return (
    <ChatInterface
      windowId="A"
      userId="user-1"
      userName="Alice"
      conversationId="test-conversation-1"
    />
  );
}