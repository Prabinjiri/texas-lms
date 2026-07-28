import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Send, User, Bot, GraduationCap, X, MessageSquare, Mic, Square, ClipboardList, ArrowLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const API_URL = import.meta.env.VITE_API_URL || '';

export default function PublicBot() {
  const [messages, setMessages] = useState([
    { id: 'welcome', content: "Hi there! I'm the Texas College AI Admissions Counselor. How can I help you today?", sender: 'bot' }
  ]);
  const [inputText, setInputText] = useState('');
  const [socket, setSocket] = useState(null);
  const [sessionId, setSessionId] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  
  // Voice recording states
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  
  // Registration Form States
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [formPrograms, setFormPrograms] = useState([]);
  const [formIntakes, setFormIntakes] = useState([]);
  const [regSuccess, setRegSuccess] = useState(false);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);
  const [regFormData, setRegFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    studyProgramId: '',
    intakeId: '',
    address: '',
    previousSchool: '',
    source: 'Chatbot',
    location: 'AI Chatbot',
    remarks: 'Submitted via Website AI Chatbot Form'
  });
  
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Make body transparent for iframe embedding
    document.body.style.backgroundColor = 'transparent';
    document.documentElement.style.backgroundColor = 'transparent';
    
    let sid = localStorage.getItem('bot_session_id');
    if (!sid) {
      sid = 'web_' + Math.random().toString(36).substring(2, 15);
      localStorage.setItem('bot_session_id', sid);
    }
    setSessionId(sid);

    const newSocket = io(API_URL);
    setSocket(newSocket);

    newSocket.on(`web_chat_reply_${sid}`, (msg) => {
      setMessages(prev => [...prev, { id: msg.id, content: msg.content, sender: 'bot' }]);
    });

    // Fetch public programs and intakes
    const fetchPublicData = async () => {
      try {
        const [progRes, intakeRes] = await Promise.all([
          fetch(`${API_URL}/api/public/programs`).then(r => r.json()),
          fetch(`${API_URL}/api/public/intakes`).then(r => r.json())
        ]);
        setFormPrograms(progRes);
        setFormIntakes(intakeRes);
      } catch (err) {
        console.error("Failed to fetch programs/intakes for chatbot form:", err);
      }
    };
    fetchPublicData();

    return () => newSocket.close();
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, showRegisterForm]);

  const sendMessage = (content) => {
    if (!content.trim() || !socket) return;

    const newMsg = { id: Date.now().toString(), content, sender: 'user' };
    setMessages(prev => [...prev, newMsg]);

    socket.emit('web_chat_message', {
      sessionId: sessionId,
      content: newMsg.content,
      platform: 'website'
    });
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    sendMessage(inputText);
    setInputText('');
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Microphone access denied:", err);
      alert("Microphone permission is required to send voice messages.");
    }
  };

  const stopRecording = () => {
    if (!mediaRecorderRef.current) return;

    mediaRecorderRef.current.onstop = async () => {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      audioChunksRef.current = [];
      setIsRecording(false);
      setIsTranscribing(true);

      const formData = new FormData();
      formData.append('audio', audioBlob, 'voice.webm');

      try {
        const res = await fetch(`${API_URL}/api/ai/transcribe`, {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (data.success && data.text) {
          sendMessage(data.text);
        } else {
          alert('Could not understand the audio. Please try again.');
        }
      } catch (err) {
        console.error(err);
        alert('Voice transcription failed.');
      } finally {
        setIsTranscribing(false);
      }
    };

    mediaRecorderRef.current.stop();
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSubmittingForm(true);
    try {
      const res = await fetch(`${API_URL}/api/public/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regFormData)
      });
      const data = await res.json();
      setRegSuccess(true);
      
      const progName = formPrograms.find(p => p.id === parseInt(regFormData.studyProgramId))?.name || 'Selected Program';
      setMessages(prev => [...prev, {
        id: 'reg_success_' + Date.now(),
        content: `🎉 Thank you, **${regFormData.fullName}**! Your interest in **${progName}** has been successfully registered. Our team will contact you soon!`,
        sender: 'bot'
      }]);

      setTimeout(() => {
        setShowRegisterForm(false);
        setRegSuccess(false);
        setRegFormData({
          fullName: '',
          email: '',
          phoneNumber: '',
          studyProgramId: '',
          intakeId: '',
          address: '',
          previousSchool: '',
          source: 'Chatbot',
          location: 'AI Chatbot',
          remarks: 'Submitted via Website AI Chatbot Form'
        });
      }, 3000);
    } catch (err) {
      console.error(err);
      alert('Failed to submit registration. Please try again.');
    } finally {
      setIsSubmittingForm(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-[9999] font-sans flex flex-col items-end" style={{ pointerEvents: 'auto' }}>
      {!isOpen && (
        <div 
          onClick={() => setIsOpen(true)}
          className="cursor-pointer select-none relative w-[90px] h-[90px]"
        >
          <div className="round-btn-div">
            <div 
              className="absolute bg-[#2e3192] text-white px-4 py-2.5 rounded-2xl shadow-lg flex flex-col items-center justify-center z-50"
              style={{ 
                right: '85px', 
                bottom: '15px', 
                minWidth: '180px',
                animation: 'widget-bounce 1.5s infinite ease-in-out'
              }}
            >
              <div className="text-[17px] font-medium font-serif leading-tight text-center">Namaste!</div>
              <div className="text-[15px] font-light leading-tight text-center mt-0.5">How can I help you?</div>
              <div 
                className="absolute w-0 h-0"
                style={{
                  borderTop: '8px solid transparent',
                  borderBottom: '8px solid transparent',
                  borderLeft: '12px solid #2e3192',
                  right: '-10px',
                  bottom: '20px'
                }}
              ></div>
            </div>
            <img 
              className="round-btn-img" 
              src="https://texasinternational.palmchatbot.com/images/texas/graduate.png" 
              alt="Graduate Mascot"
            />
          </div>
        </div>
      )}

      {isOpen && (
        <div className="w-[350px] sm:w-[380px] h-[550px] max-h-[85vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
          {/* Header */}
          <div className="bg-[#2e3192] p-4 text-white flex items-center justify-between shadow-md z-10 relative border-b-2 border-[#ec008d]">
            <div className="flex items-center gap-3">
              {showRegisterForm ? (
                <button 
                  onClick={() => setShowRegisterForm(false)}
                  className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <ArrowLeft size={20} />
                </button>
              ) : (
                <img 
                  src="https://texasinternational.palmchatbot.com/images/texas/logo.png" 
                  alt="Texas Logo" 
                  className="h-9 object-contain bg-white/10 p-1 rounded"
                />
              )}
              <div>
                <h1 className="font-bold text-[14px] leading-tight tracking-tight">
                  {showRegisterForm ? 'Quick Application Form' : 'Texas College'}
                </h1>
                <p className="text-slate-300 text-[11px] font-medium">
                  {showRegisterForm ? 'Submit your details' : 'Your Virtual Assistant'}
                </p>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="text-slate-300 hover:text-white transition-colors"
            >
              <X size={22} />
            </button>
          </div>
          
          {/* Apply Banner (visible in chat view) */}
          {!showRegisterForm && (
            <div className="bg-indigo-50 border-b border-indigo-100 px-4 py-2 flex items-center justify-between text-xs">
              <span className="font-bold text-[#2e3192]">Interested in Admissions?</span>
              <button 
                onClick={() => setShowRegisterForm(true)}
                className="bg-[#2e3192] hover:bg-[#1a1c66] text-white px-2.5 py-1 rounded-lg font-bold shadow-sm transition-colors flex items-center gap-1"
              >
                <ClipboardList size={12} /> Apply Now
              </button>
            </div>
          )}

          {showRegisterForm ? (
            /* Registration Form View */
            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
              {regSuccess ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-100">
                    ✓
                  </div>
                  <h3 className="font-black text-slate-800 text-lg">Details Submitted!</h3>
                  <p className="text-sm text-slate-500">Thank you for registering. Returning to chat...</p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Full Name *</label>
                    <input 
                      type="text" 
                      required
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs text-slate-700 bg-white"
                      value={regFormData.fullName}
                      onChange={e => setRegFormData({ ...regFormData, fullName: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Phone Number *</label>
                      <input 
                        type="tel" 
                        required
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs text-slate-700 bg-white"
                        value={regFormData.phoneNumber}
                        onChange={e => setRegFormData({ ...regFormData, phoneNumber: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Email Address *</label>
                      <input 
                        type="email" 
                        required
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs text-slate-700 bg-white"
                        value={regFormData.email}
                        onChange={e => setRegFormData({ ...regFormData, email: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Select Program *</label>
                    <select 
                      required
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs text-slate-700 bg-white appearance-none"
                      value={regFormData.studyProgramId}
                      onChange={e => setRegFormData({ ...regFormData, studyProgramId: e.target.value })}
                    >
                      <option value="">-- Choose Program --</option>
                      {formPrograms.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  {formIntakes.length > 0 && (
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Preferred Intake *</label>
                      <select 
                        required
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs text-slate-700 bg-white appearance-none"
                        value={regFormData.intakeId}
                        onChange={e => setRegFormData({ ...regFormData, intakeId: e.target.value })}
                      >
                        <option value="">-- Choose Intake --</option>
                        {formIntakes.map(i => (
                          <option key={i.id} value={i.id}>{i.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Previous School / College</label>
                    <input 
                      type="text" 
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs text-slate-700 bg-white"
                      value={regFormData.previousSchool}
                      onChange={e => setRegFormData({ ...regFormData, previousSchool: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Address / Location</label>
                    <input 
                      type="text" 
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 text-xs text-slate-700 bg-white"
                      value={regFormData.address}
                      onChange={e => setRegFormData({ ...regFormData, address: e.target.value })}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingForm}
                    className="w-full bg-[#2e3192] hover:bg-[#1a1c66] text-white py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-md disabled:opacity-50 mt-4 flex items-center justify-center gap-1"
                  >
                    <ClipboardList size={14} /> {isSubmittingForm ? 'Submitting...' : 'Submit Application'}
                  </button>
                </>
              )}
            </form>
          ) : (
            /* Chat Messages View */
            <>
              {/* Messages list */}
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-slate-50">
                <div className="text-center text-xs text-slate-400 my-2">Chat started</div>
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.sender === 'bot' && (
                      <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center mr-2 flex-shrink-0 mt-1">
                        <Bot size={14} className="text-[#2e3192]" />
                      </div>
                    )}
                    <div className={`max-w-[80%] p-3 text-sm ${
                      msg.sender === 'user' 
                        ? 'bg-[#2e3192] text-white rounded-2xl rounded-tr-sm shadow-sm' 
                        : 'bg-white text-slate-700 rounded-2xl rounded-tl-sm shadow-sm border border-slate-100 markdown-body'
                    }`}>
                      {msg.sender === 'bot' ? (
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      ) : (
                        msg.content
                      )}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick suggestions chips */}
              <div className="px-3 py-2 bg-slate-50 flex gap-2 overflow-x-auto border-t border-slate-100 scrollbar-none">
                <button
                  onClick={() => setShowRegisterForm(true)}
                  className="flex-shrink-0 bg-rose-50 border border-rose-200 hover:border-rose-400 text-rose-600 px-3 py-1 rounded-full text-xs font-black shadow-sm transition-all flex items-center gap-1"
                >
                  <ClipboardList size={12} /> Apply Now
                </button>
                {['BSc CSIT Fees', 'BBA Admission', 'Scholarships', 'Contact Info'].map((text) => (
                  <button
                    key={text}
                    onClick={() => sendMessage(text)}
                    className="flex-shrink-0 bg-white border border-[#2e3192]/20 hover:border-[#2e3192] text-[#2e3192] px-3 py-1 rounded-full text-xs font-semibold shadow-sm transition-all"
                  >
                    {text}
                  </button>
                ))}
              </div>

              {/* Form and Voice Input */}
              <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
                {isTranscribing ? (
                  <div className="flex-1 text-center py-2 text-sm text-slate-500 animate-pulse">
                    Transcribing voice...
                  </div>
                ) : (
                  <input 
                    type="text" 
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={isRecording ? "Listening..." : "Type your message..."}
                    disabled={isRecording}
                    className="flex-1 bg-slate-100 border-0 rounded-full px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-600 outline-none transition-all"
                  />
                )}

                {/* Voice Mic Button */}
                <button
                  type="button"
                  onClick={toggleRecording}
                  disabled={isTranscribing}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isRecording 
                      ? 'bg-rose-600 text-white animate-pulse' 
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  {isRecording ? <Square size={16} /> : <Mic size={16} />}
                </button>

                {/* Submit Button */}
                <button 
                  type="submit"
                  disabled={!inputText.trim() || isRecording || isTranscribing}
                  className="w-10 h-10 bg-[#2e3192] text-white rounded-full flex items-center justify-center flex-shrink-0 hover:bg-[#1a1c66] disabled:opacity-50 disabled:hover:bg-[#2e3192] transition-all shadow-sm"
                >
                  <Send size={16} className="ml-0.5" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
