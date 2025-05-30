import React, { createContext, useContext, useState } from 'react';
import messagesData from '../data/messages.json';

interface Message {
  id: string;
  from: string;
  to: string;
  text: string;
  timestamp: string;
  read: boolean;
}

interface MessageContextType {
  messages: Message[];
  sendMessage: (from: string, to: string, text: string) => void;
  getConversation: (user1: string, user2: string) => Message[];
  unreadCount: (userId: string) => number;
  markAsRead: (messageIds: string[]) => void;
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

export const MessageProvider = ({ children }: { children: React.ReactNode }) => {
  const [messages, setMessages] = useState<Message[]>(messagesData.messages);

  const sendMessage = (from: string, to: string, text: string) => {
    const newMessage: Message = {
      id: `msg-${Date.now()}`,
      from,
      to,
      text,
      timestamp: new Date().toISOString(),
      read: false
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const getConversation = (user1: string, user2: string) => {
    return messages.filter(
      msg => 
        (msg.from === user1 && msg.to === user2) ||
        (msg.from === user2 && msg.to === user1)
    ).sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  };

  const unreadCount = (userId: string) => {
    return messages.filter(msg => msg.to === userId && !msg.read).length;
  };

  const markAsRead = (messageIds: string[]) => {
    setMessages(prev =>
      prev.map(msg =>
        messageIds.includes(msg.id) ? { ...msg, read: true } : msg
      )
    );
  };

  return (
    <MessageContext.Provider value={{ 
      messages, 
      sendMessage, 
      getConversation, 
      unreadCount,
      markAsRead 
    }}>
      {children}
    </MessageContext.Provider>
  );
};

export const useMessages = () => {
  const context = useContext(MessageContext);
  if (context === undefined) {
    throw new Error('useMessages must be used within a MessageProvider');
  }
  return context;
};