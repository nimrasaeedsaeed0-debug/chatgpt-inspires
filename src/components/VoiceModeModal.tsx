'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, Mic, MicOff, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { UserSettings } from '../lib/types';

interface VoiceModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendTranscript: (text: string) => void;
  settings: UserSettings;
}

export const VoiceModeModal: React.FC<VoiceModeModalProps> = ({
  isOpen,
  onClose,
  onSendTranscript,
  settings,
}) => {
  const [status, setStatus] = useState<'listening' | 'thinking' | 'speaking'>('listening');
  const [transcript, setTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen) {
      if (typeof window !== 'undefined') {
        window.speechSynthesis?.cancel();
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      return;
    }

    startListening();

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
    };
  }, [isOpen]);

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setStatus('listening');
        setTranscript('');
      };

      recognition.onresult = (event: any) => {
        let current = '';
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
        }
        setTranscript(current);
      };

      recognition.onerror = () => {
        setStatus('listening');
      };

      recognition.onend = () => {
        if (transcript.trim()) {
          handleVoiceQuery(transcript);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error(err);
    }
  };

  const handleVoiceQuery = async (query: string) => {
    setStatus('thinking');
    // Short voice conversational simulation
    let reply = `I heard you ask: "${query}". I am analyzing your request and here is the key takeaway: everything is set up and working seamlessly.`;
    if (query.toLowerCase().includes('hello') || query.toLowerCase().includes('hi')) {
      reply = `Hello ${settings.userName || 'Ahmad'}! How can I assist you with your projects or store today?`;
    } else if (query.toLowerCase().includes('store') || query.toLowerCase().includes('shopify')) {
      reply = `For your store, focusing on fast mobile load speeds and high-contrast call-to-actions will give you the best conversion boost.`;
    }

    setAiResponse(reply);
    setStatus('speaking');

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(reply);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.onend = () => {
        setStatus('listening');
        startListening();
      };
      window.speechSynthesis.speak(utterance);
    } else {
      setTimeout(() => {
        setStatus('listening');
        startListening();
      }, 3000);
    }

    onSendTranscript(query);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#000000]/95 backdrop-blur-xl z-50 flex flex-col items-center justify-between p-6 animate-in fade-in duration-300 select-none">
      {/* Top Bar */}
      <div className="w-full max-w-4xl flex items-center justify-between">
        <div className="flex items-center gap-2 text-zinc-400 text-sm">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span className="font-medium text-white">ChatGPT Voice Mode</span>
        </div>
        <button
          onClick={onClose}
          className="p-2 text-zinc-400 hover:text-white bg-[#1e1e1e] hover:bg-[#2c2c2c] rounded-full transition"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Center Animated Pulsing Orb */}
      <div className="flex flex-col items-center justify-center my-auto text-center max-w-md">
        <div className="relative mb-10">
          <div className="w-48 h-48 rounded-full bg-gradient-to-tr from-emerald-500 via-teal-400 to-cyan-500 flex items-center justify-center voice-orb shadow-2xl">
            <div className="w-36 h-36 rounded-full bg-gradient-to-br from-black/80 to-zinc-900/90 backdrop-blur-sm flex items-center justify-center">
              {status === 'listening' && <Mic className="w-12 h-12 text-emerald-400 animate-pulse" />}
              {status === 'thinking' && <Sparkles className="w-12 h-12 text-purple-400 animate-spin" />}
              {status === 'speaking' && <Volume2 className="w-12 h-12 text-cyan-400 animate-bounce" />}
            </div>
          </div>
        </div>

        {/* Status Text */}
        <div className="text-zinc-400 text-sm uppercase tracking-widest font-semibold mb-2">
          {status === 'listening' && 'Listening...'}
          {status === 'thinking' && 'Thinking...'}
          {status === 'speaking' && 'Speaking...'}
        </div>

        {/* Transcript Output */}
        <div className="min-h-[48px] text-zinc-200 text-lg font-medium leading-relaxed px-4">
          {transcript ? `"${transcript}"` : aiResponse ? `"${aiResponse}"` : 'Speak naturally to ChatGPT...'}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center gap-4">
        <button
          onClick={onClose}
          className="px-6 py-2.5 bg-[#212121] hover:bg-[#2c2c2c] text-white text-sm font-medium rounded-full border border-[#383838] transition"
        >
          End Voice Chat
        </button>
      </div>
    </div>
  );
};
