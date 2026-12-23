import React, { useState, useRef, useEffect } from 'react';
import { X, Send, User } from 'lucide-react';
import { useMessages } from '../../contexts/MessageContext';
import { useAuth } from '../../contexts/AuthContext';
import { Message } from '../../services/messageService';
import { composerKeyDown } from '../messages/MessageParts';
import { FormattedMessage } from '../../utils/messageFormatting';

interface ChatWindowProps {
  recipient: {
    id: string;
    name: string;
    avatar: string;
  };
  currentUserId: string;
  onClose: () => void;
}

const ChatWindow = ({ recipient, currentUserId, onClose }: ChatWindowProps) => {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const initializingRef = useRef(false);
  const { sendMessage: sendMessageAPI, getOrCreateConversation, getConversation, markConversationRead } = useMessages();
  const { user } = useAuth();


  useEffect(() => {
    const initializeConversation = async () => {
      // Prevent multiple simultaneous initialization calls
      if (initializingRef.current || initialized) return;
      
      try {
        initializingRef.current = true;
        setLoading(true);
        
        const convId = await getOrCreateConversation(parseInt(currentUserId), parseInt(recipient.id));
        setConversationId(convId);
        
        // Load existing messages
        const conversationMessages = await getConversation(convId);
        setMessages(conversationMessages);
        
        // Mark conversation as read (don't await to prevent blocking)
        markConversationRead(convId).catch(error => {
          console.error('Failed to mark conversation as read:', error);
        });
        
        setInitialized(true);
      } catch (error) {
        console.error('Failed to initialize conversation:', error);
      } finally {
        setLoading(false);
        initializingRef.current = false;
      }
    };

    initializeConversation();
  }, [currentUserId, recipient.id]); // Removed functions from dependency array to prevent re-runs

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !conversationId || sendingMessage || !initialized) return;

    const messageText = message.trim();
    setMessage(''); // Clear input immediately for better UX
    setSendingMessage(true);

    try {
      const newMessage = await sendMessageAPI(parseInt(recipient.id), messageText);
      setMessages(prev => [...prev, newMessage]);
    } catch (error) {
      console.error('Failed to send message:', error);
      // Restore message text on error
      setMessage(messageText);
    } finally {
      setSendingMessage(false);
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-lg h-[600px] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            {recipient.avatar ? (
              <img
                src={recipient.avatar}
                alt={recipient.name}
                className="w-10 h-10 rounded-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
            ) : null}
            <div 
              className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center"
              style={{ display: recipient.avatar ? 'none' : 'flex' }}
            >
              <User className="w-6 h-6 text-gray-600" />
            </div>
            <div>
              <h3 className="font-medium">{recipient.name}</h3>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              <p>No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.sender_id === parseInt(currentUserId) ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[70%] rounded-lg p-3 ${
                    msg.sender_id === parseInt(currentUserId)
                      ? 'bg-secondary-500 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <FormattedMessage text={msg.text} />
                  <p className={`text-xs mt-1 ${
                    msg.sender_id === parseInt(currentUserId) ? 'text-secondary-100' : 'text-gray-500'
                  }`}>
                    {formatTime(msg.sent_at)}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200">
          <div className="flex gap-2">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => composerKeyDown(e, () => e.currentTarget.form?.requestSubmit())}
              placeholder="Type your message..."
              rows={2}
              disabled={sendingMessage || !initialized}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent disabled:opacity-50 resize-y"
              style={{ maxHeight: '200px' }}
            />
            <button
              type="submit"
              disabled={sendingMessage || !initialized || !message.trim()}
              className="px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sendingMessage ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChatWindow;