import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { UserAgent, Inviter, Web } from 'sip.js';
import {
  Phone, Delete, X, PhoneForwarded, Users, MessageSquare,
  TrendingUp, Smile, Meh, Frown, ChevronDown, ChevronUp,
  Mic, MicOff, Activity, AlertCircle, RotateCcw, PhoneOff, Monitor, Laptop
} from 'lucide-react';

// ─── Sentiment Engine ───────────────────────────────────────────────────────
const POSITIVE = [
  // English
  'interested','excited','confirmed','agreed','yes','will visit','schedule','visit','happy',
  'great','positive','sure','definitely','come','available','good','willing','want','love',
  'perfect','excellent','amazing','thanks','thank','looking forward','ready','okay','ok',
  'open','consider','call back','callback','keen','eager','please','wonderful','fantastic',
  'appreciate','helpful','impressed','convenient','free','anytime','absolutely','of course',
  // Nepali (romanized + Devanagari)
  'ruchi chha','aauchu','huncha','thik chha','yes garchu','visit garchu','aunu chha',
  'maan chha','ramro','sahi','thikai','garchu','aau','hunchha','aaunu','interested chhu',
  'राम्रो','हुन्छ','आउँछु','ठीक छ','मन छ','सही','आउनु','गर्छु','जान्छु','हो','सक्छु',
  'खुसी','राजी','तयार','सम्भव','मिल्छ','आउने','जाने',
];
const NEGATIVE = [
  // English
  'not interested','no','busy','angry','wrong number','refuse','reject','never','stop',
  'waste','bad','terrible','awful','unhappy','disconnect','blocked','annoying','expensive',
  "can't afford",'not now','hung up','rude','offensive','already enrolled',
  "don't call","do not call",'remove','unsubscribe','bothering','harassing','spam',
  'useless','pointless','irrelevant','scam','fraud','misleading',
  // Nepali (romanized + Devanagari)
  'chaina','hudaina','nagarnu','naruchi','busy chhu','ghar chhu','samay chaina',
  'pasa chaina','mahango','sakdina','napai','naboli','naraakhnu','hataaunu',
  'छैन','हुँदैन','गर्दिन','मन छैन','व्यस्त','समय छैन','रुचि छैन','नचाहिने',
  'नगर्नु','हटाउनु','नबोल्नु','नआउनु','नाइ','नराम्रो','खराब',
];
const NEUTRAL_BOOST = [
  // English
  'maybe','perhaps','think about','will check','discuss','family','parents','let me know',
  'not sure','unsure','pending','hold on','wait',
  // Nepali
  'sochchu','parivaar','gharwala','pछi','bhanchu','sochu','thaha chaina','herne',
  'पछि','सोच्छु','परिवार','थाहा छैन','हेर्ने','भन्छु','कुर्नु',
];

function analyzeSentiment(text) {
  if (!text || text.trim().length < 3) return { label: 'neutral', score: 50, pos: [], neg: [], neu: [] };
  const lower  = text.toLowerCase();
  const posHits = POSITIVE.filter(w => lower.includes(w));
  const negHits = NEGATIVE.filter(w => lower.includes(w));
  const neuHits = NEUTRAL_BOOST.filter(w => lower.includes(w));
  const posScore = posHits.length * 10;
  const negScore = negHits.length * 10;
  const total    = posScore + negScore + (neuHits.length * 3) + 10;
  const pct      = Math.round((posScore / total) * 100);
  let label = 'neutral';
  if (posHits.length > negHits.length && posHits.length > 0) label = 'positive';
  if (negHits.length > posHits.length && negHits.length > 0) label = 'negative';
  const score = label === 'positive' ? Math.max(55, pct) : label === 'negative' ? Math.min(45, 100 - pct) : 50;
  return { label, score, pos: posHits.slice(0, 5), neg: negHits.slice(0, 5), neu: neuHits.slice(0, 3) };
}

const SENTIMENT_CFG = {
  positive: {
    icon: Smile, bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700',
    bar: 'bg-emerald-500', label: '😊 Positive', badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  },
  neutral: {
    icon: Meh, bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700',
    bar: 'bg-amber-400', label: '😐 Neutral', badge: 'bg-amber-100 text-amber-700 border-amber-200',
  },
  negative: {
    icon: Frown, bg: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-700',
    bar: 'bg-rose-500', label: '😟 Negative', badge: 'bg-rose-100 text-rose-700 border-rose-200',
  },
};

// ─── Tone Generation (eyeBeam style) ────────────────────────────────────────
const playTone = (freq1, freq2, duration = 200) => {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc1.frequency.value = freq1;
    osc2.frequency.value = freq2;
    gain.gain.value = 0.1;

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start();
    osc2.start();

    setTimeout(() => {
      osc1.stop();
      osc2.stop();
      audioCtx.close();
    }, duration);
  } catch (e) {
    console.warn("AudioContext not supported or blocked");
  }
};

const dtmfTones = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477]
};

const playRingtone = (stopRef) => {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const gain = audioCtx.createGain();
    gain.gain.value = 0.05;
    gain.connect(audioCtx.destination);

    const playLoop = () => {
      if (stopRef.current) { audioCtx.close(); return; }
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      osc1.frequency.value = 440;
      osc2.frequency.value = 480;
      osc1.connect(gain);
      osc2.connect(gain);
      osc1.start();
      osc2.start();
      setTimeout(() => {
        osc1.stop();
        osc2.stop();
        setTimeout(playLoop, 2000);
      }, 1000);
    };
    playLoop();
  } catch (e) {}
};

// ─── Animated Voice Waveform ────────────────────────────────────────────────
const VoiceWave = ({ active }) => (
  <div className="flex items-end justify-center gap-[3px] h-5">
    {[1, 2, 3, 4, 5, 4, 3, 2, 1].map((h, i) => (
      <div
        key={i}
        className={`w-[3px] rounded-full transition-all ${active ? 'bg-rose-500' : 'bg-slate-300'}`}
        style={{
          height: active ? `${h * 4}px` : '4px',
          animation: active ? `pulse-bar ${0.5 + i * 0.1}s ease-in-out infinite alternate` : 'none',
        }}
      />
    ))}
    <style>{`
      @keyframes pulse-bar {
        from { transform: scaleY(0.4); }
        to   { transform: scaleY(1.2); }
      }
    `}</style>
  </div>
);

// ─── Sentiment Panel ────────────────────────────────────────────────────────
const SentimentPanel = ({ text, isListening }) => {
  const result = useMemo(() => analyzeSentiment(text), [text]);
  const cfg    = SENTIMENT_CFG[result.label];
  const Icon   = cfg.icon;
  const hasHits = result.pos.length > 0 || result.neg.length > 0 || result.neu.length > 0;

  return (
    <div className={`rounded-2xl border p-3 transition-all duration-500 ${cfg.bg} ${cfg.border}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon size={16} className={cfg.text} />
          <span className={`text-xs font-black ${cfg.text}`}>{cfg.label}</span>
          {isListening && (
            <span className="text-[9px] font-black text-rose-600 bg-rose-100 border border-rose-200 px-1.5 py-0.5 rounded-full animate-pulse flex items-center gap-0.5">
              <Activity size={8} /> LIVE
            </span>
          )}
        </div>
        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${cfg.badge}`}>
          {result.score}% positive
        </span>
      </div>

      {/* Sentiment bar */}
      <div className="w-full bg-white/60 rounded-full h-2 overflow-hidden mb-2">
        <div
          className={`h-2 rounded-full transition-all duration-700 ${cfg.bar}`}
          style={{ width: `${result.score}%` }}
        />
      </div>

      {/* Keyword pills */}
      {hasHits && (
        <div className="flex flex-wrap gap-1 mt-2">
          {result.pos.map(w => (
            <span key={w} className="text-[9px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded-full">+{w}</span>
          ))}
          {result.neg.map(w => (
            <span key={w} className="text-[9px] font-bold bg-rose-100 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded-full">−{w}</span>
          ))}
          {result.neu.map(w => (
            <span key={w} className="text-[9px] font-bold bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-full">~{w}</span>
          ))}
        </div>
      )}
      {!hasHits && text.trim().length > 2 && (
        <p className="text-[10px] text-slate-400 text-center">Keep talking — listening for sentiment signals…</p>
      )}
    </div>
  );
};

// ─── Voice Transcript Panel ─────────────────────────────────────────────────
const VoiceTranscriptPanel = ({ transcript, interim, isListening, isSupported, onToggle, onClear, lang, onLangChange }) => (
  <div className="bg-slate-900 rounded-2xl border border-slate-700 overflow-hidden">
    {/* Header */}
    <div className="flex items-center justify-between px-3 py-2 bg-slate-800">
      <div className="flex items-center gap-2">
        <VoiceWave active={isListening} />
        <span className="text-[11px] font-black text-slate-300">
          {isListening ? (lang === 'ne-NP' ? 'सुन्दैछ…' : 'Listening…') : 'Voice Transcript'}
        </span>
      </div>
      <div className="flex items-center gap-2">
        {/* Language toggle */}
        <div className="flex bg-slate-700 rounded-lg p-0.5 gap-0.5">
          <button
            onClick={() => { if (!isListening) onLangChange('ne-NP'); }}
            disabled={isListening}
            className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all ${
              lang === 'ne-NP' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >🇳🇵 NP</button>
          <button
            onClick={() => { if (!isListening) onLangChange('en-US'); }}
            disabled={isListening}
            className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all ${
              lang === 'en-US' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >🇬🇧 EN</button>
        </div>
        {transcript.trim().length > 0 && (
          <button onClick={onClear} className="text-[9px] font-bold text-slate-500 hover:text-slate-300 transition-colors">
            Clear
          </button>
        )}
        {!isSupported ? (
          <div className="flex items-center gap-1 text-[9px] font-bold text-amber-400">
            <AlertCircle size={10} /> Chrome only
          </div>
        ) : (
          <button
            onClick={onToggle}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-black transition-all ${
              isListening
                ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
          >
            {isListening ? <><MicOff size={11} /> Stop</> : <><Mic size={11} /> Start</>}
          </button>
        )}
      </div>
    </div>

    {/* Transcript area */}
    <div className="px-3 py-2 min-h-[56px] max-h-[100px] overflow-y-auto">
      {transcript.trim() === '' && interim.trim() === '' ? (
        <p className="text-[11px] text-slate-500 italic">
          {isSupported
            ? (lang === 'ne-NP'
                ? '🇳🇵 नेपालीमा बोल्नुस् — ट्रान्सक्रिप्ट यहाँ देखिनेछ।'
                : '🇬🇧 Press Start and speak in English.')
            : 'Voice recognition requires Chrome or Edge browser.'}
        </p>
      ) : (
        <p className="text-[11px] text-slate-200 leading-relaxed">
          {transcript}
          {interim && <span className="text-slate-500 italic"> {interim}</span>}
        </p>
      )}
    </div>
  </div>
);

// ─── Main DialerPad ─────────────────────────────────────────────────────────
const DialerPad = ({ initialNumber = '', student = null, onClose, user }) => {
  const navigate = useNavigate();
  const [number, setNumber]               = useState(initialNumber || '');
  const [lastNumber, setLastNumber]       = useState('');
  const [isCalling, setIsCalling]         = useState(false);
  const [isHangupLoading, setIsHangupLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError]                 = useState('');
  const [extensions, setExtensions]       = useState([]);
  const [callMode, setCallMode]           = useState(() => localStorage.getItem('dialerMode') || 'desk'); // 'desk' | 'browser'
  const [userAgent, setUserAgent]         = useState(null);
  const [session, setSession]             = useState(null);
  const audioRemoteRef                    = useRef(null);
  const stopRingingRef                    = useRef(false);
  const [callDuration, setCallDuration]   = useState(0);
  const timerRef                          = useRef(null);

  const [showNotes, setShowNotes]         = useState(false);
  const [notes, setNotes]                 = useState('');
  const [isSaving, setIsSaving]           = useState(false);
  const [saveSuccess, setSaveSuccess]     = useState(false);
  const [sentimentEnabled, setSentimentEnabled] = useState(
    () => localStorage.getItem('sentimentEnabled') !== 'false'
  );

  const toggleSentiment = () => {
    setSentimentEnabled(prev => {
      const next = !prev;
      localStorage.setItem('sentimentEnabled', String(next));
      if (!next) { setShowNotes(false); stopListening(); }
      return next;
    });
  };

  // Voice recognition state
  const [isListening, setIsListening]     = useState(false);
  const [transcript, setTranscript]       = useState('');
  const [interim, setInterim]             = useState('');
  const [voiceMode, setVoiceMode]         = useState(false); // text vs voice tab
  const [voiceLang, setVoiceLang]         = useState('ne-NP'); // ne-NP or en-US
  const recognitionRef                    = useRef(null);

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const isSupported       = !!SpeechRecognition;

  // Combined text for sentiment
  const analysisText = voiceMode ? transcript : notes;
  const sentiment    = useMemo(() => analyzeSentiment(analysisText), [analysisText]);

  useEffect(() => { if (initialNumber) setNumber(initialNumber); }, [initialNumber]);

  useEffect(() => {
    const fetchExtensions = async () => {
      try {
        const res = await axios.get('/api/dialer/extensions', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setExtensions(res.data.filter(u => u.extension !== user?.extension));
      } catch {}
    };
    fetchExtensions();
    if (callMode === 'browser') {
      setupWebRTC();
    }
    return () => {
      if (userAgent) userAgent.stop();
    };
  }, [callMode]);

  const setupWebRTC = async () => {
    if (!user?.extension || !user?.sipPassword) return;
    try {
      const settingsRes = await axios.get('/api/dialer/settings', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const { issabel_host, issabel_wss_port } = settingsRes.data;
      if (!issabel_host) return;

      const uri = UserAgent.makeURI(`sip:${user.extension}@${issabel_host}`);
      const transportOptions = {
        server: `wss://${issabel_host}:${issabel_wss_port || '8089'}/ws`,
        connectionTimeout: 10,
        traceSip: true
      };

      const ua = new UserAgent({
        uri,
        transportOptions,
        authorizationUsername: user.extension,
        authorizationPassword: user.sipPassword,
        displayName: user.fullName,
        delegate: {
          onConnect: () => setStatusMessage('Browser Phone: Connected'),
          onDisconnect: (error) => setStatusMessage(error ? 'Browser Phone: Error' : 'Browser Phone: Disconnected'),
        }
      });

      await ua.start();
      setUserAgent(ua);
    } catch (err) {
      console.error('WebRTC Setup Error:', err);
      // We don't have access to issabel_host here if it failed before fetching, 
      // but usually it fails on ua.start() due to SSL cert issue.
      const hostMatch = err.message?.match(/wss:\/\/(.+?):/);
      setError(
        <>
          WEBRTC FAILED TO INITIALIZE. CHECK SETTINGS.<br/>
          <span style={{textTransform: 'none', fontSize: '9px'}} className="text-rose-300">
            (If using self-signed SSL, <a href="#" onClick={(e) => { e.preventDefault(); alert('Please check your PBX SSL Certificate or WSS port 8089 connection.'); }} className="underline">click here for info</a>)
          </span>
        </>
      );
    }
  };

  // Cleanup recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.continuous       = true;
    recognition.interimResults   = true;
    recognition.lang             = voiceLang;
    recognition.maxAlternatives  = 1;

    recognition.onresult = (e) => {
      let finalText = '';
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' ';
        else interimText += e.results[i][0].transcript;
      }
      if (finalText) setTranscript(prev => prev + finalText);
      setInterim(interimText);
    };

    recognition.onerror = (e) => {
      if (e.error !== 'no-speech') { setIsListening(false); }
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterim('');
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [SpeechRecognition]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterim('');
  }, []);

  const toggleListening = () => isListening ? stopListening() : startListening();

  const saveSentimentLog = async () => {
    if (!student?.studentNumber) return;
    const s = analyzeSentiment(analysisText);
    setIsSaving(true);
    try {
      await axios.post(`/api/students/${student.studentNumber}/calls`, {
        callStatus: 'Completed',
        callRemarks: notes.trim() || null,
        sentimentLabel: s.label,
        sentimentScore: s.score,
        callTranscript: transcript.trim() || null,
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      setSaveSuccess(true);
      setTimeout(() => onClose(), 1500);
    } catch (err) {
      console.error('Save sentiment failed:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyPress = (digit) => {
    setNumber(prev => prev + digit);
    const tones = dtmfTones[digit];
    if (tones) playTone(tones[0], tones[1]);
  };

  const handleDelete      = () => setNumber(prev => prev.slice(0, -1));
  const handleAgentSelect = (e) => setNumber(e.target.value);

  const toggleCallMode = () => {
    const next = callMode === 'desk' ? 'browser' : 'desk';
    setCallMode(next);
    localStorage.setItem('dialerMode', next);
    setError('');
    setStatusMessage(`Switched to ${next === 'desk' ? 'Desk Phone' : 'Browser'} mode.`);
  };

  const handleCall = async () => {
    if (!number.trim()) return;
    const agentExtension = user?.extension;
    if (!agentExtension) { setError('No PBX extension configured.'); return; }

    stopRingingRef.current = false;
    playRingtone(stopRingingRef);

    if (callMode === 'browser') {
      handleBrowserCall();
    } else {
      handleDeskCall(agentExtension);
    }
  };

  useEffect(() => {
    if (isCalling) {
      setCallDuration(0);
      timerRef.current = setInterval(() => setCallDuration(d => d + 1), 1000);
    } else {
      clearInterval(timerRef.current);
      stopRingingRef.current = true;
    }
    return () => clearInterval(timerRef.current);
  }, [isCalling]);

  const formatTime = (sec) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleBrowserCall = async () => {
    if (!userAgent) {
      setError('Browser phone not ready. Please check SIP settings.');
      return;
    }
    setIsCalling(true);
    setError('');
    setStatusMessage(`Calling ${number} via Browser...`);
    setLastNumber(number);

    try {
      const target = UserAgent.makeURI(`sip:${number}@${userAgent.configuration.uri.host}`);
      const inviter = new Inviter(userAgent, target);
      
      inviter.stateChange.addListener((newState) => {
        if (newState === 'Terminated') {
          setIsCalling(false);
          setSession(null);
        }
      });

      await inviter.invite({
        sessionDescriptionHandlerOptions: {
          constraints: { audio: true, video: false }
        }
      });

      // Handle remote audio
      inviter.sessionDescriptionHandler.peerConnection.ontrack = (event) => {
        if (audioRemoteRef.current) {
          audioRemoteRef.current.srcObject = event.streams[0];
        }
      };

      setSession(inviter);
      setShowNotes(true);
    } catch (err) {
      setError('WebRTC call failed.');
      setIsCalling(false);
    }
  };

  const handleDeskCall = async (agentExtension) => {
    setIsCalling(true); setError('');
    setStatusMessage(`Ringing your softphone (Ext ${agentExtension})...`);
    try {
      setLastNumber(number);
      await axios.post('/api/dialer/originate', {
        studentPhone: number, agentExtension, studentNumber: student?.studentNumber || null,
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      setStatusMessage('Dialing... Pick up your softphone!');
      setShowNotes(true);
      setTimeout(() => { setStatusMessage(''); }, 6000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to initiate call.');
      setStatusMessage(''); setIsCalling(false);
    }
  };

  const handleHangup = async () => {
    if (callMode === 'browser') {
      if (session) {
        try {
          // Attempt both methods; one will throw depending on session state, but that's fine.
          if (session.cancel) await session.cancel();
          if (session.bye) await session.bye();
        } catch (e) {
          console.error("Hangup handled:", e);
        }
        setSession(null);
      }
      setIsCalling(false);
      setStatusMessage('Call ended.');
      setTimeout(() => setStatusMessage(''), 2000);
      return;
    }
    const agentExtension = user?.extension;
    if (!agentExtension) return;
    setIsHangupLoading(true);
    setError('');
    try {
      await axios.post('/api/dialer/hangup', { agentExtension }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStatusMessage('Call cut successfully.');
      setIsCalling(false);
      setTimeout(() => setStatusMessage(''), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to hang up.');
      setIsCalling(false); // Force close the call state even on error so user isn't stuck
    } finally {
      setIsHangupLoading(false);
    }
  };

  const handleRedial = () => {
    if (lastNumber) {
      setNumber(lastNumber);
      setStatusMessage('Redialing ' + lastNumber + '...');
      setTimeout(() => setStatusMessage(''), 2000);
    }
  };

  const handleTransfer = async () => {
    if (!number.trim()) return;
    const agentExtension = user?.extension;
    if (!agentExtension) { setError('No PBX extension configured.'); return; }
    setIsCalling(true); setError('');
    setStatusMessage(`Transferring to ${number}...`);
    try {
      await axios.post('/api/dialer/transfer', {
        agentExtension, targetExtension: number,
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      setStatusMessage('Transfer successful!');
      setTimeout(() => onClose(), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to transfer call.');
      setStatusMessage(''); setIsCalling(false);
    }
  };

  const numpadKeys = [
    { key: '1', letters: '' }, { key: '2', letters: 'ABC' }, { key: '3', letters: 'DEF' },
    { key: '4', letters: 'GHI' }, { key: '5', letters: 'JKL' }, { key: '6', letters: 'MNO' },
    { key: '7', letters: 'PQRS' }, { key: '8', letters: 'TUV' }, { key: '9', letters: 'WXYZ' },
    { key: '*', letters: '' }, { key: '0', letters: '+' }, { key: '#', letters: '' },
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col border border-slate-100 max-h-[95vh] overflow-y-auto">

        {/* Header */}
        <div className="bg-slate-50 px-5 py-4 border-b border-slate-100 flex justify-between items-center sticky top-0 z-10">
          <div>
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Phone size={16} className="text-indigo-500" /> System Dialer
            </h3>
            {student && (
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mt-1">
                Active: {student.fullName}
              </p>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={toggleCallMode}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[9px] font-black transition-all shadow-sm ${
                callMode === 'browser' 
                  ? 'bg-indigo-600 text-white shadow-indigo-200' 
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {callMode === 'browser' ? <Laptop size={12} /> : <Phone size={12} />}
              {callMode === 'browser' ? 'BROWSER' : 'DESK'}
            </button>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Extensions */}
        <div className="px-6 pt-4">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Users size={14} className="text-slate-400" />
            </div>
            <select
              className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 outline-none appearance-none cursor-pointer"
              onChange={handleAgentSelect}
              value={extensions.some(e => e.extension === number) ? number : ""}
            >
              <option value="" disabled>Select internal agent to dial/transfer...</option>
              {extensions.map(ext => (
                <option key={ext.extension} value={ext.extension}>{ext.fullName} (Ext: {ext.extension})</option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <span className="text-xs text-slate-400 font-bold">▼</span>
            </div>
          </div>
        </div>

        {/* LCD Display — eyeBeam Style */}
        <div className="px-6 pt-6 pb-4">
          <div className="bg-[#1a1a1a] rounded-2xl p-4 border-2 border-slate-300 shadow-inner relative overflow-hidden">
            {/* Screen shine */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
            
            <div className="flex justify-between items-start mb-2">
               <span className="text-[9px] font-bold text-cyan-400 uppercase tracking-tighter">Line 1: {callMode === 'browser' ? 'SIP-WEB' : 'PBX-DESK'}</span>
               <span className="text-[10px] font-mono text-cyan-400/80">{isCalling ? formatTime(callDuration) : '00:00'}</span>
            </div>

            <div className="h-10 flex items-center justify-center mb-1">
              <input
                type="text" value={number} onChange={(e) => setNumber(e.target.value)}
                className="w-full text-center text-3xl font-mono font-bold text-cyan-300 bg-transparent outline-none tracking-widest placeholder-cyan-900"
                placeholder="READY" readOnly={isCalling}
              />
            </div>

            <div className="h-4 flex items-center justify-center">
              {statusMessage && (
                <span className="text-[10px] font-bold text-cyan-400 animate-pulse uppercase tracking-wider">
                  {statusMessage}
                </span>
              )}
              {error && <span className="text-[10px] font-bold text-rose-400 uppercase">{error}</span>}
              {!statusMessage && !error && !isCalling && (
                <span className="text-[9px] text-cyan-900 font-bold tracking-widest uppercase">Select Contact or Dial</span>
              )}
            </div>
          </div>
        </div>

        {/* Numpad — eyeBeam Style */}
        <div className="px-10 pb-4 bg-slate-100/50 pt-6">
          <div className="grid grid-cols-3 gap-y-4 gap-x-5 mb-8">
            {numpadKeys.map((btn) => (
              <button 
                key={btn.key} 
                disabled={isCalling && callMode === 'desk'} 
                onClick={() => handleKeyPress(btn.key)}
                className="w-[60px] h-[50px] mx-auto rounded-xl bg-gradient-to-b from-slate-50 to-slate-200 border-b-4 border-slate-400 shadow-md hover:from-white hover:to-slate-100 active:border-b-0 active:translate-y-[2px] transition-all flex flex-col items-center justify-center group"
              >
                <span className="text-xl font-black text-slate-700 group-active:text-indigo-600">{btn.key}</span>
                {btn.letters && <span className="text-[8px] font-black text-slate-400 tracking-widest leading-none">{btn.letters}</span>}
              </button>
            ))}
          </div>

          {/* Call Controls — eyeBeam Style */}
          <div className="flex items-center justify-center gap-6 mb-6">
            <button 
              onClick={handleRedial} 
              disabled={isCalling || !lastNumber}
              className="w-12 h-12 rounded-full flex items-center justify-center bg-slate-200 text-slate-600 border-2 border-slate-300 hover:bg-slate-300 disabled:opacity-30 transition-all shadow-sm"
              title="Redial"
            >
              <RotateCcw size={18} />
            </button>
            
            {isCalling ? (
              <button 
                onClick={handleHangup} 
                disabled={isHangupLoading}
                className="w-20 h-20 rounded-full flex items-center justify-center bg-gradient-to-b from-rose-400 to-rose-600 border-b-4 border-rose-800 shadow-xl shadow-rose-200 hover:scale-105 active:border-b-0 active:translate-y-[4px] transition-all"
                title="Hang up"
              >
                <PhoneOff size={32} className="text-white drop-shadow-md" />
              </button>
            ) : (
              <button 
                onClick={handleCall} 
                disabled={!number}
                className="w-20 h-20 rounded-full flex items-center justify-center bg-gradient-to-b from-emerald-400 to-emerald-600 border-b-4 border-emerald-800 shadow-xl shadow-emerald-200 hover:scale-105 active:border-b-0 active:translate-y-[4px] transition-all"
                title="Call"
              >
                <Phone size={32} className="text-white drop-shadow-md" />
              </button>
            )}

            <button 
              onClick={handleTransfer} 
              disabled={isCalling || !number}
              className="w-12 h-12 rounded-full flex items-center justify-center bg-indigo-100 text-indigo-600 border-2 border-indigo-200 hover:bg-indigo-200 disabled:opacity-30 transition-all shadow-sm"
              title="Transfer"
            >
              <PhoneForwarded size={18} />
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 mb-4">
             <button onClick={handleDelete} disabled={isCalling || !number} className="text-[10px] font-black text-slate-400 hover:text-rose-500 flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-slate-200 transition-all">
                <Delete size={12} /> CLEAR
             </button>
          </div>

          {/* Notes Toggle */}
          {sentimentEnabled && (
            <button onClick={() => setShowNotes(p => !p)}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-[10px] font-black transition-all border ${
                showNotes ? 'bg-indigo-600 text-white border-indigo-700 shadow-inner' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}>
              <span className="flex items-center gap-2">
                <Activity size={12} />
                CALL ACTIVITIES & SENTIMENT
              </span>
              {showNotes ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
        </div>

        {/* Expandable Sentiment Panel — only when feature is enabled */}
        {sentimentEnabled && showNotes && (
          <div className="px-6 pb-6 space-y-3 border-t border-slate-100 pt-4 bg-slate-50/50">

            {/* Mode tabs: Text vs Voice */}
            <div className="flex bg-slate-200 rounded-xl p-1 gap-1">
              <button onClick={() => setVoiceMode(false)}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition-all ${
                  !voiceMode ? 'bg-white text-slate-800 shadow' : 'text-slate-500 hover:text-slate-700'
                }`}>
                <MessageSquare size={11} /> Text Notes
              </button>
              <button onClick={() => setVoiceMode(true)}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition-all ${
                  voiceMode
                    ? isListening ? 'bg-rose-500 text-white shadow animate-pulse' : 'bg-indigo-600 text-white shadow'
                    : 'text-slate-500 hover:text-slate-700'
                }`}>
                <Mic size={11} /> {isListening ? 'Listening…' : 'Voice Analysis'}
              </button>
            </div>

            {/* Text mode */}
            {!voiceMode && (
              <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)}
                placeholder="Type call notes… e.g. 'Student was interested and confirmed a visit next week'"
                className="w-full text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 resize-none placeholder-slate-300 transition-all"
              />
            )}

            {/* Voice mode */}
            {voiceMode && (
              <VoiceTranscriptPanel
                transcript={transcript}
                interim={interim}
                isListening={isListening}
                isSupported={isSupported}
                onToggle={toggleListening}
                onClear={() => { setTranscript(''); setInterim(''); }}
                lang={voiceLang}
                onLangChange={setVoiceLang}
              />
            )}

            {/* Sentiment result */}
            {analysisText.trim().length > 2
              ? <SentimentPanel text={analysisText} isListening={isListening} />
              : (
                <p className="text-[10px] text-slate-400 text-center py-1">
                  <TrendingUp size={10} className="inline mr-1" />
                  {voiceMode ? 'Press Start and speak to analyse call sentiment live' : 'Type notes to analyse sentiment'}
                </p>
              )
            }

            {/* Save & Close button */}
            {student && analysisText.trim().length > 2 && (
              <button
                onClick={saveSentimentLog}
                disabled={isSaving || saveSuccess}
                className={`w-full py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all ${
                  saveSuccess
                    ? 'bg-emerald-500 text-white'
                    : isSaving
                    ? 'bg-slate-300 text-slate-500 cursor-wait'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                }`}
              >
                {saveSuccess ? '✅ Saved to Call Log!' : isSaving ? 'Saving…' : '💾 Save & Close'}
              </button>
            )}
          </div>
        )}

        {/* Hidden Remote Audio */}
        <audio ref={audioRemoteRef} autoPlay />
      </div>
    </div>
  );
};

export default DialerPad;
