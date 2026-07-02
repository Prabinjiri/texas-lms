import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone } from 'lucide-react';

/**
 * PWAInstallBanner
 * Shows a floating install banner on any page.
 * - Listens for beforeinstallprompt (Chrome/Edge Android + Desktop)
 * - Auto-dismisses after 10 seconds if ignored
 * - Dismissed state is stored in sessionStorage (shown once per session)
 */
const PWAInstallBanner = ({ appName = 'Texas LMS', compact = false }) => {
  const [prompt, setPrompt]       = useState(null);
  const [visible, setVisible]     = useState(false);
  const [installing, setInstalling] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    // Already dismissed this session
    if (sessionStorage.getItem('pwa_banner_dismissed')) return;

    const handler = (e) => {
      e.preventDefault();
      setPrompt(e);
      setVisible(true);
    };

    // Chrome/Android handler
    window.addEventListener('beforeinstallprompt', handler);

    // iOS manual show (after 2 seconds)
    if (isIOSDevice && !window.navigator.standalone) {
      const timer = setTimeout(() => setVisible(true), 2000);
      return () => clearTimeout(timer);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const handleInstall = async () => {
    if (!prompt) return;
    setInstalling(true);
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === 'accepted') {
      setVisible(false);
    }
    setInstalling(false);
  };

  const handleDismiss = () => {
    sessionStorage.setItem('pwa_banner_dismissed', '1');
    setVisible(false);
  };

  if (!visible) return null;

  if (compact) {
    // Small pill version for forms
    return (
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9999] flex flex-col items-center gap-1 w-[90%] max-w-sm">
        <div className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-full shadow-2xl border border-slate-700 w-full justify-between animate-fade-in">
          <div className="flex items-center gap-2 overflow-hidden">
            <Smartphone size={14} className="text-indigo-400 shrink-0" />
            <span className="text-[10px] font-bold whitespace-nowrap truncate">Install {appName} App</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {isIOS ? (
              <span className="text-[9px] font-bold text-slate-400">Share &gt; Add to Home</span>
            ) : (
              <button
                onClick={handleInstall}
                disabled={installing}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black px-3 py-1 rounded-full transition-all"
              >
                {installing ? '…' : 'Install'}
              </button>
            )}
            <button onClick={handleDismiss} className="text-slate-500 hover:text-white transition-colors ml-1 p-1">
              <X size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Full banner version for main app pages
  return (
    <div className="fixed bottom-5 right-5 left-5 md:left-auto z-[9999] md:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-slide-up">
      {/* Top accent */}
      <div className="h-1 bg-gradient-to-r from-indigo-600 to-violet-600" />
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-indigo-100 rounded-xl shrink-0">
            <Smartphone size={20} className="text-indigo-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-black text-slate-900 text-sm">Install {appName}</p>
            <p className="text-xs text-slate-500 mt-0.5 leading-snug">
              {isIOS 
                ? "Tap 'Share' and then 'Add to Home Screen' to use this system as a dedicated app."
                : "Add to your home screen for quick access — works offline too!"}
            </p>
          </div>
          <button onClick={handleDismiss} className="text-slate-400 hover:text-slate-600 transition-colors shrink-0 mt-0.5">
            <X size={16} />
          </button>
        </div>
        
        {!isIOS && (
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleInstall}
              disabled={installing}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black py-2.5 rounded-xl transition-all shadow-sm"
            >
              <Download size={13} />
              {installing ? 'Installing…' : 'Install App'}
            </button>
            <button
              onClick={handleDismiss}
              className="px-4 text-xs font-bold text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all"
            >
              Later
            </button>
          </div>
        )}

        {isIOS && (
          <button
            onClick={handleDismiss}
            className="w-full mt-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black py-2.5 rounded-xl transition-all"
          >
            Got it
          </button>
        )}
      </div>
    </div>
  );
};

export default PWAInstallBanner;
