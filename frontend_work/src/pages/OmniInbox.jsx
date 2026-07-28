import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { MessageSquare, Send, Globe, User, Clock, Phone, MapPin, MessageCircle } from 'lucide-react';
import DebouncedTextarea from '../components/DebouncedTextarea';

function OmniInbox() {
  const [conversations, setConversations] = useState([]);
  const [activeConvo, setActiveConvo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversations();

    const backendUrl = window.location.hostname === 'localhost' ? 'http://localhost:5001' : '';
    socketRef.current = io(backendUrl);

    socketRef.current.on('new_inbound_message', (data) => {
      fetchConversations();
      if (activeConvo && data.conversation.id === activeConvo.id) {
        setMessages(prev => [...prev, data.message]);
      }
    });

    socketRef.current.on('new_outbound_message', (data) => {
      fetchConversations();
      if (activeConvo && data.conversationId === activeConvo.id) {
        setMessages(prev => [...prev, data.message]);
      }
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, [activeConvo]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const res = await axios.get('/api/chat/conversations', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setConversations(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadMessages = async (convo) => {
    setActiveConvo(convo);
    try {
      const res = await axios.get(`/api/chat/conversations/${convo.id}/messages`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setMessages(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSend = async () => {
    if (!replyText.trim() || !activeConvo) return;
    try {
      await axios.post('/api/chat/send', {
        conversationId: activeConvo.id,
        content: replyText
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setReplyText('');
    } catch (err) {
      console.error(err);
    }
  };

  const toggleBot = async () => {
    if (!activeConvo) return;
    try {
      const newStatus = !activeConvo.botActive;
      await axios.post(`/api/chat/conversations/${activeConvo.id}/toggle-bot`, {
        botActive: newStatus
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setActiveConvo(prev => ({ ...prev, botActive: newStatus }));
      fetchConversations();
    } catch (err) {
      console.error(err);
    }
  };


  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getPlatformIcon = (platform) => {
    switch(platform) {
      case 'facebook': case 'page': return <MessageCircle size={16} className="text-blue-600" />;
      case 'instagram': return <MessageCircle size={16} className="text-pink-600" />;
      case 'website': return <Globe size={16} className="text-emerald-500" />;
      default: return <MessageSquare size={16} />;
    }
  };

  return (
    <div className="flex h-[calc(100vh-64px)] bg-slate-50 border-t border-slate-200">
      {/* LEFT PANE - Inbox List */}
      <div className="w-80 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
            <MessageSquare size={20} className="text-indigo-600" /> Omni Inbox
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map(convo => (
            <div 
              key={convo.id}
              onClick={() => loadMessages(convo)}
              className={`p-4 border-b border-slate-100 cursor-pointer transition-all ${activeConvo?.id === convo.id ? 'bg-indigo-50 border-l-4 border-l-indigo-600' : 'hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex justify-between items-start mb-1">
                <span className="font-bold text-sm text-slate-800 flex items-center gap-1">
                  {getPlatformIcon(convo.contact.platform)}
                  {convo.contact.name}
                </span>
                <span className="text-[10px] text-slate-400">
                  {new Date(convo.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                {convo.messages[0]?.content || "Started a conversation"}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* MIDDLE PANE - Chat Window */}
      <div className="flex-1 flex flex-col bg-white">
        {activeConvo ? (
          <>
            <div className="p-4 border-b border-slate-200 bg-white flex justify-between items-center shadow-sm z-10">
              <div>
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  {getPlatformIcon(activeConvo.contact.platform)}
                  {activeConvo.contact.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 capitalize">via {activeConvo.contact.platform}</p>
              </div>
              <button
                onClick={toggleBot}
                className={`text-xs font-bold px-3 py-1.5 rounded-full transition-colors ${activeConvo.botActive ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
              >
                {activeConvo.botActive ? '🤖 AI Auto-Reply: ON' : '👤 Manual Handoff: AI OFF'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-slate-50 flex flex-col gap-4">
              {messages.map(msg => {
                const isOurSide = msg.senderType === 'agent' || msg.senderType === 'bot';
                return (
                  <div key={msg.id} className={`max-w-[70%] p-3 rounded-2xl text-sm shadow-sm flex flex-col ${isOurSide ? 'bg-indigo-600 text-white self-end rounded-tr-none' : 'bg-white border border-slate-200 text-slate-700 self-start rounded-tl-none'}`}>
                    {msg.senderType === 'bot' && (
                      <span className="text-[10px] font-bold text-indigo-200 mb-1 flex items-center gap-1">
                        🤖 AI Assistant
                      </span>
                    )}
                    {msg.senderType === 'agent' && (
                      <span className="text-[10px] font-bold text-indigo-200 mb-1 flex items-center gap-1">
                        👤 Human Agent
                      </span>
                    )}
                    <span>{msg.content}</span>
                    <div className={`text-[9px] mt-1 text-right ${isOurSide ? 'text-indigo-200' : 'text-slate-400'}`}>
                    {new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </div>
                </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex items-end gap-2">
              <DebouncedTextarea 
                value={replyText}
                onChange={setReplyText}
                onKeyDown={handleKeyPress}
                placeholder="Type your reply here... (Press Enter to send)"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none min-h-[48px] max-h-[120px]"
                rows="1"
              />
              <button 
                onClick={handleSend}
                disabled={!replyText.trim()}
                className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex justify-center items-center hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 transition-colors"
              >
                <Send size={20} className="-ml-1 mt-1" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 bg-slate-50">
            <MessageSquare size={64} className="text-slate-200 mb-4" />
            <p className="text-lg font-medium text-slate-500">Select a conversation to start chatting</p>
          </div>
        )}
      </div>

      {/* RIGHT PANE - Lead Info */}
      {activeConvo && (
        <div className="w-80 bg-white border-l border-slate-200 flex flex-col">
          <div className="p-6 border-b border-slate-100 flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mb-3 text-indigo-600">
              <User size={32} />
            </div>
            <h3 className="font-bold text-slate-800 text-lg">{activeConvo.contact.name}</h3>
            <span className="px-2.5 py-1 bg-indigo-50 text-indigo-600 text-xs font-black rounded-full mt-2 uppercase tracking-widest">
              {activeConvo.contact.platform} Lead
            </span>
          </div>
          
          <div className="p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3 text-sm text-slate-600">
               <Clock size={16} className="text-slate-400" /> 
               Started {new Date(activeConvo.createdAt).toLocaleDateString()}
            </div>
            
            <hr className="border-slate-100 my-2" />
            
            <button className="w-full py-2.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl text-sm font-bold transition-colors">
              Convert to Student
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default OmniInbox;
