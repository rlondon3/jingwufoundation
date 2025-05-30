import React, { useState } from 'react';
import { useMessages } from '../contexts/MessageContext';
import ChatWindow from '../components/community/ChatWindow';
import communityData from '../data/community.json';

const MessagesPage = () => {
  const { messages, unreadCount } = useMessages();
  const [selectedUser, setSelectedUser] = useState(null);
  
  // Get current user from community data
  const currentUser = communityData.students.find(s => 
    s.role === 'admin' ? s.email === 'sifu@kungfu.academy' : s.email === 'student@kungfu.academy'
  );

  // Get unique conversations
  const conversations = messages.reduce((acc, msg) => {
    const otherUserId = msg.from === currentUser.id ? msg.to : msg.from;
    if (!acc.find(conv => conv.userId === otherUserId)) {
      const user = communityData.students.find(s => s.id === otherUserId);
      if (user) {
        const unreadMessages = messages.filter(m => 
          m.to === currentUser.id && 
          m.from === otherUserId && 
          !m.read
        ).length;
        
        acc.push({
          userId: otherUserId,
          name: user.name,
          avatar: user.avatar,
          lastMessage: msg.text,
          timestamp: msg.timestamp,
          unread: unreadMessages
        });
      }
    }
    return acc;
  }, []);

  // Sort conversations by timestamp
  conversations.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return date.toLocaleDateString([], { weekday: 'long' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-8">Messages</h1>

        <div className="bg-white rounded-lg border border-gray-200">
          {conversations.map(conv => (
            <button
              key={conv.userId}
              onClick={() => setSelectedUser(conv)}
              className="w-full flex items-center gap-4 p-4 hover:bg-gray-50 border-b border-gray-200 last:border-b-0"
            >
              <img
                src={conv.avatar}
                alt={conv.name}
                className="w-12 h-12 rounded-full object-cover"
              />
              <div className="flex-1 text-left">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">{conv.name}</h3>
                  <span className="text-sm text-gray-500">
                    {formatTime(conv.timestamp)}
                  </span>
                </div>
                <p className="text-sm text-gray-600 truncate">{conv.lastMessage}</p>
              </div>
              {conv.unread > 0 && (
                <span className="bg-secondary-500 text-white text-xs px-2 py-1 rounded-full animate-pulse">
                  {conv.unread}
                </span>
              )}
            </button>
          ))}

          {conversations.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              No messages yet
            </div>
          )}
        </div>

        {selectedUser && (
          <ChatWindow
            recipient={selectedUser}
            currentUserId={currentUser.id}
            onClose={() => setSelectedUser(null)}
          />
        )}
      </div>
    </div>
  );
};

export default MessagesPage;