import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { MessageCircle, X, Send } from 'lucide-react';

const generateSessionId = () => '_' + Math.random().toString(36).substr(2, 9);

function LiveChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [sessionId, setSessionId] = useState('');
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    let savedSession = localStorage.getItem('chat_session_id');
    if (!savedSession) {
      savedSession = generateSessionId();
      localStorage.setItem('chat_session_id', savedSession);
    }
    setSessionId(savedSession);

    const backendUrl = window.location.hostname === 'localhost' ? 'http://localhost:5001' : '';
    socketRef.current = io(backendUrl);

    socketRef.current.on(`web_chat_reply_${savedSession}`, (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = () => {
    if (!inputText.trim()) return;

    const newMsg = {
      id: Date.now(),
      senderType: 'contact',
      content: inputText,
      createdAt: new Date().toISOString()
    };

    setMessages(prev => [...prev, newMsg]);

    socketRef.current.emit('web_chat_message', {
      sessionId,
      content: inputText
    });

    setInputText('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9999]">
      {isOpen ? (
        <div className="w-80 h-96 bg-white rounded-2xl shadow-2xl flex flex-col border border-slate-200 overflow-hidden transform transition-all duration-300">
          <div className="bg-indigo-600 p-4 text-white flex justify-between items-center">
            <div>
              <h3 className="font-bold text-sm">Live Support</h3>
              <p className="text-xs text-indigo-200">We usually reply in a few minutes.</p>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white hover:text-rose-200">
              <X size={20} />
            </button>
          </div>
          
          <div className="flex-1 p-4 overflow-y-auto bg-slate-50 flex flex-col gap-3">
            {messages.length === 0 ? (
              <div className="text-center text-slate-400 text-xs mt-10">
                Send us a message to start chatting!
              </div>
            ) : (
              messages.map(msg => (
                <div key={msg.id} className={`max-w-[80%] p-2.5 rounded-xl text-sm ${msg.senderType === 'contact' ? 'bg-indigo-600 text-white self-end rounded-tr-none' : 'bg-white border border-slate-200 text-slate-700 self-start rounded-tl-none'}`}>
                  {msg.content}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
            <input 
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Type your message..."
              className="flex-1 bg-slate-100 border-none rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <button onClick={handleSend} className="w-9 h-9 rounded-full bg-indigo-600 text-white flex justify-center items-center hover:bg-indigo-700 shrink-0">
              <Send size={16} className="-ml-0.5 mt-0.5" />
            </button>
          </div>
        </div>
      ) : (
        <button 
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 bg-indigo-600 rounded-full flex justify-center items-center text-white shadow-xl hover:scale-105 hover:bg-indigo-700 transition-all cursor-pointer"
        >
          <MessageCircle size={28} />
        </button>
      )}
    </div>
  );
}

export default LiveChatWidget;
