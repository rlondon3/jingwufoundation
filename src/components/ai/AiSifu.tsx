import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, MinusCircle, Bot, Send } from 'lucide-react';

const AiSifu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [message, setMessage] = useState('');
  const [conversation, setConversation] = useState<Array<{
    type: 'user' | 'sifu';
    text: string;
    translation?: string;
  }>>([
    {
      type: 'sifu',
      text: '欢迎! Welcome! I am your AI Sifu. How may I assist you today?',
      translation: 'Huānyíng! Welcome!'
    }
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    // Add user message
    setConversation(prev => [...prev, { type: 'user', text: message }]);

    // Simulate AI response (in a real app, this would call an API)
    setTimeout(() => {
      setConversation(prev => [...prev, {
        type: 'sifu',
        text: 'This is a placeholder response. In production, this would connect to an AI service.',
        translation: '这是一个占位符响应。在生产环境中，这将连接到AI服务。'
      }]);
    }, 1000);

    setMessage('');
  };

  return (
    <>
      {/* Chat button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 bg-secondary-500 text-white p-4 rounded-full shadow-lg hover:bg-secondary-600 transition-colors ${
          isOpen ? 'hidden' : ''
        }`}
      >
        <MessageCircle className="w-6 h-6" />
      </button>

      {/* Chat window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ 
              opacity: 1, 
              y: 0,
              height: isMinimized ? 'auto' : '600px'
            }}
            exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-6 right-6 w-96 bg-white rounded-lg shadow-xl overflow-hidden border border-gray-200 ${
              isMinimized ? 'h-auto' : 'h-[600px]'
            }`}
          >
            {/* Header */}
            <div className="bg-secondary-500 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-6 h-6" />
                <h3 className="font-medium">AI Sifu</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <MinusCircle className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Chat messages */}
                <div className="p-4 h-[calc(100%-8rem)] overflow-y-auto space-y-4">
                  {conversation.map((msg, index) => (
                    <div
                      key={index}
                      className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg p-3 ${
                          msg.type === 'user'
                            ? 'bg-secondary-500 text-white'
                            : 'bg-gray-100'
                        }`}
                      >
                        <p>{msg.text}</p>
                        {msg.translation && (
                          <p className={`text-sm mt-1 ${
                            msg.type === 'user'
                              ? 'text-secondary-100'
                              : 'text-gray-500'
                          }`}>
                            {msg.translation}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Input form */}
                <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Ask about martial arts or Chinese language..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AiSifu;