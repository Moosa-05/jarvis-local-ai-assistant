import React, { useRef, useEffect, useState } from 'react';
import { useJarvis } from '../context/JarvisContext';
import { MessageBubble } from './MessageBubble';
import { EmptyState } from './EmptyState';
import { LoadingIndicator } from './LoadingIndicator';
import { ArrowDown } from 'lucide-react';

export const ChatWindow: React.FC = () => {
  const { activeConversation, sendMessage } = useJarvis();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [userHasScrolledUp, setUserHasScrolledUp] = useState(false);

  const messages = activeConversation?.messages || [];
  const isThinking = messages.some((m) => m.isThinking && !m.content);
  const lastMessageContent = messages.length > 0 ? messages[messages.length - 1].content : '';

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    // Check if user is scrolled up more than 100px from bottom
    const isBottom = scrollHeight - scrollTop - clientHeight < 100;
    setUserHasScrolledUp(!isBottom);
  };

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      setUserHasScrolledUp(false);
    }
  };

  // Auto-scroll when new messages or tokens arrive, ONLY IF user hasn't manually scrolled up
  useEffect(() => {
    if (!userHasScrolledUp && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, lastMessageContent, isThinking]);

  // Show EmptyState only when no messages exist in active conversation
  if (!activeConversation || messages.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-transparent relative overflow-hidden">
      {/* Messages Scroll Container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-6 space-y-4"
      >
        <div className="w-full max-w-4xl mx-auto">
          {messages.map((message) => {
            if (message.isThinking && !message.content) {
              return <LoadingIndicator key={message.id} />;
            }
            return (
              <MessageBubble
                key={message.id}
                message={message}
                onRetry={(content) => sendMessage(content)}
              />
            );
          })}
        </div>
      </div>

      {/* Floating button to jump to newest messages if user scrolled up */}
      {userHasScrolledUp && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-4 right-8 p-2 rounded-full bg-[#182035] hover:bg-[#202a47] border border-slate-700 text-[#00F0FF] shadow-lg transition-all z-20 flex items-center gap-1 text-xs font-mono"
          title="Scroll to bottom"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
