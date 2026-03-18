
import React, { useState, useRef, useEffect } from 'react';
import { Bot, Zap, Activity, Users, MessageSquare, ArrowRight, ShieldCheck, Loader2, Send, PhoneForwarded, User, Sparkles } from 'lucide-react';
import { View, Case, CaseStatus, CasePriority } from '../types';
import { chatWithAI } from '../services/geminiService';

interface VirtualAgentsProps {
  onEscalate: (transcript: string[]) => void;
}

const VirtualAgents: React.FC<VirtualAgentsProps> = ({ onEscalate }) => {
  const [isSimulating, setIsSimulating] = useState(false);
  const [messages, setMessages] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [canEscalate, setCanEscalate] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const startSimulation = () => {
    setIsSimulating(true);
    setMessages([{ role: 'model', text: "Hello! Thank you for calling SLAQ Support. I'm your virtual assistant. How can I help you today?" }]);
    setCanEscalate(false);
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userText = input;
    setInput("");
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const systemInstruction = `
        You are a Frontline Virtual AI Agent for SLAQ. 
        Your goal is to handle basic inquiries like billing questions, address changes, or basic product info.
        If the user mentions words like 'frustrated', 'manager', 'human', or describes a complex technical failure (e.g., 'entire server rack melted', 'legal dispute'), 
        you should politely acknowledge and tell them you are transferring them to a human specialist.
        KEEP RESPONSES CONCISE.
      `;

      const response = await chatWithAI(userText, history);
      setMessages(prev => [...prev, { role: 'model', text: response }]);
      
      // Heuristic for escalation detection
      if (response.toLowerCase().includes('transfer') || response.toLowerCase().includes('human') || response.toLowerCase().includes('specialist')) {
        setCanEscalate(true);
      }
    } catch (e) {
      setMessages(prev => [...prev, { role: 'model', text: "I'm having trouble processing that. Let me connect you to a human agent." }]);
      setCanEscalate(true);
    } finally {
      setIsLoading(false);
    }
  };

  const performEscalation = () => {
    const transcript = messages.map(m => `${m.role === 'user' ? 'Customer' : 'Virtual Agent'}: ${m.text}`);
    onEscalate(transcript);
  };

  return (
    <div className="flex h-full bg-slate-50 overflow-hidden">
      {/* Left Panel: Fleet Monitoring */}
      <div className="w-1/2 flex flex-col p-8 border-r border-slate-200 overflow-y-auto custom-scrollbar">
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-brand-primary text-white rounded-lg shadow-lg shadow-blue-600/20">
              <Zap size={24} />
            </div>
            <h2 className="text-3xl font-bold text-slate-900">AI Agent Fleet</h2>
          </div>
          <p className="text-slate-500">Monitor and orchestrate customer-facing virtual agents.</p>
        </header>

        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <Activity className="text-brand-primary" size={20} />
              <span className="text-[10px] font-black text-green-500 uppercase tracking-widest">Active</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900">12</h3>
            <p className="text-xs text-slate-500 font-medium">Bots Currently Handling Calls</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <Users className="text-brand-accent" size={20} />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Resolved</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900">842</h3>
            <p className="text-xs text-slate-500 font-medium">Inquiries Closed Today</p>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Deployed Configurations</h3>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between group hover:border-brand-primary transition cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Frontline Billing Bot v2.4</h4>
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-tighter">Model: Gemini 3 Flash</p>
              </div>
            </div>
            <ArrowRight size={18} className="text-slate-300 group-hover:text-brand-primary group-hover:translate-x-1 transition" />
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between group hover:border-brand-primary transition cursor-pointer opacity-50">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
                <Activity size={20} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Triage Diagnostician v1.0</h4>
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-tighter">Model: Gemini 3 Pro</p>
              </div>
            </div>
            <span className="text-[9px] font-bold bg-slate-100 text-slate-400 px-2 py-1 rounded">DORMANT</span>
          </div>
        </div>

        <div className="mt-12 bg-slate-900 rounded-2xl p-6 text-white shadow-xl shadow-slate-900/10">
          <h3 className="text-lg font-bold mb-2">Simulation Engine</h3>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            Run a sandbox session to test the AI's response logic and escalation triggers before deploying to the public line.
          </p>
          <button 
            onClick={startSimulation}
            disabled={isSimulating}
            className="w-full py-3 bg-brand-primary rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition disabled:opacity-50"
          >
            <Bot size={20} /> {isSimulating ? 'Simulation Active' : 'Start Sandbox Test'}
          </button>
        </div>
      </div>

      {/* Right Panel: Simulation Chat */}
      <div className="w-1/2 bg-white flex flex-col relative">
        {!isSimulating ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-300 p-12 text-center">
            <MessageSquare size={48} className="mb-4 opacity-20" />
            <h3 className="text-slate-400 font-bold text-lg mb-2">Interface Standby</h3>
            <p className="text-sm max-w-xs">Start a simulation on the left to monitor real-time virtual agent interactions.</p>
          </div>
        ) : (
          <>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-primary rounded-full flex items-center justify-center text-white shadow-lg shadow-blue-600/20">
                  <Bot size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Virtual Agent Sandbox</h3>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Real-time Link Active</span>
                  </div>
                </div>
              </div>
              {canEscalate && (
                <button 
                  onClick={performEscalation}
                  className="bg-brand-alert text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-red-700 transition animate-bounce shadow-lg shadow-red-600/20"
                >
                  <PhoneForwarded size={14} /> ESCALATE TO HUMAN
                </button>
              )}
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-fixed opacity-95">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                  <div className={`flex gap-3 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center border shadow-sm ${m.role === 'user' ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-800 text-white'}`}>
                      {m.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                    </div>
                    <div className={`p-4 rounded-2xl text-sm shadow-sm border ${
                      m.role === 'user' 
                      ? 'bg-brand-primary text-white border-brand-primary/20 rounded-tr-sm' 
                      : 'bg-white text-slate-700 border-slate-100 rounded-tl-sm'
                    }`}>
                      <p className="leading-relaxed font-medium">{m.text}</p>
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin text-brand-primary" />
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">Agent Thinking...</span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 bg-white border-t border-slate-100">
              <div className="relative flex items-center">
                <input 
                  type="text"
                  className="w-full pl-4 pr-16 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-brand-primary outline-none transition-all"
                  placeholder="Type customer input to simulate..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                />
                <button 
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="absolute right-3 p-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition disabled:opacity-50"
                >
                  <Send size={18} />
                </button>
              </div>
              <div className="mt-4 flex items-center justify-center gap-4 text-[9px] font-black text-slate-300 uppercase tracking-[0.2em]">
                <div className="flex items-center gap-1"><Sparkles size={10} /> Auto-Escalation Detection</div>
                <div className="flex items-center gap-1"><ShieldCheck size={10} /> Compliance Scanning</div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default VirtualAgents;
