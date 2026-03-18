
import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Search, MapPin, Play, Pause, Wand2, Send, Save, AlertCircle, FileText, Volume2, User, X, Check, File, Smile, Meh, Frown, Copy, ShieldCheck, ShieldAlert, Zap, RefreshCw, AlertTriangle, ExternalLink, HelpCircle, ChevronRight, History, ClipboardList } from 'lucide-react';
import { AIAnalysis, Case, CaseStatus, CasePriority, TranscriptLine } from '../types';
import * as GeminiService from '../services/geminiService';

interface ActiveCaseProps {
  initialCase?: Case | null;
}

const ActiveCase: React.FC<ActiveCaseProps> = ({ initialCase }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [notes, setNotes] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isPendingAutoAnalyze, setIsPendingAutoAnalyze] = useState(false);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [groundingQuery, setGroundingQuery] = useState("");
  const [groundingResults, setGroundingResults] = useState<{text: string | undefined, groundingChunks: any[]} | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isPlayingTTS, setIsPlayingTTS] = useState(false);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [micError, setMicError] = useState<{message: string, type: 'denied' | 'notfound' | 'other'} | null>(null);
  const [playingLineIndex, setPlayingLineIndex] = useState<number | null>(null);
  const [showTroubleshooting, setShowTroubleshooting] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const isFirstRender = useRef(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Refs for auto-save to access latest state without re-running effect
  const stateRef = useRef({ transcript, notes, customerName, caseId, analysis, initialCase });
  useEffect(() => {
    stateRef.current = { transcript, notes, customerName, caseId, analysis, initialCase };
  }, [transcript, notes, customerName, caseId, analysis, initialCase]);

  useEffect(() => {
    if (initialCase) {
      setCaseId(initialCase.id);
      setCustomerName(initialCase.customerName);
      setTranscript(initialCase.transcript || []);
      setNotes(initialCase.notes || "");
      setAnalysis(initialCase.aiAnalysis || null);
    } else {
      setCaseId(null);
      setCustomerName("");
      setTranscript([]);
      setNotes("");
      setAnalysis(null);
    }
    isFirstRender.current = true;
  }, [initialCase]);

  // Auto-save logic (every 2 minutes)
  useEffect(() => {
    const autoSaveInterval = setInterval(() => {
      const { transcript, notes, customerName } = stateRef.current;
      // Only auto-save if there's actual content
      if (transcript.length > 0 || notes.trim().length > 0 || customerName.trim().length > 0) {
        performSave(true);
      }
    }, 120000); // 2 minutes

    return () => clearInterval(autoSaveInterval);
  }, []);

  // Proactive permission checking
  useEffect(() => {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' as PermissionName })
        .then(permissionStatus => {
          if (permissionStatus.state === 'denied') {
            setMicError({
              type: 'denied',
              message: "Microphone access is currently blocked by your browser settings."
            });
          }
          permissionStatus.onchange = () => {
            if (permissionStatus.state === 'granted') {
              setMicError(null);
              setShowTroubleshooting(false);
            }
            if (permissionStatus.state === 'denied') {
              setMicError({
                type: 'denied',
                message: "Microphone access was blocked. Recording features are disabled."
              });
            }
          };
        })
        .catch(err => console.debug("Permissions API check skipped:", err));
    }
  }, []);

  // Auto-analysis debounce effect
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (transcript.length === 0 && notes.trim() === "") {
      setAnalysis(null);
      return;
    }

    setIsPendingAutoAnalyze(true);
    const timer = setTimeout(() => {
      handleAnalyze();
    }, 1500);

    return () => {
      clearTimeout(timer);
      setIsPendingAutoAnalyze(false);
    };
  }, [transcript, notes]);

  const performSave = (isDraft: boolean) => {
    const { transcript, notes, customerName, caseId, analysis, initialCase } = stateRef.current;
    const id = caseId || `CSE-${Math.floor(1000 + Math.random() * 9000)}`;
    
    const caseData: Case = {
        id: id,
        customerName: customerName || "Anonymous Customer",
        customerTier: initialCase?.customerTier || "Standard",
        timestamp: initialCase?.timestamp || new Date().toISOString(),
        status: isDraft ? CaseStatus.IN_PROGRESS : CaseStatus.RESOLVED,
        priority: (analysis?.priority as CasePriority) || initialCase?.priority || CasePriority.MEDIUM,
        summary: analysis?.summary ? analysis.summary : (notes.substring(0, 60) || (isDraft ? "Draft Case" : "Resolved Case")),
        transcript: transcript,
        notes: notes,
        aiAnalysis: analysis || undefined
    };

    const existingCases = JSON.parse(localStorage.getItem('slaq-cases') || '[]');
    const otherCases = existingCases.filter((c: Case) => c.id !== id);
    const updatedCases = [caseData, ...otherCases];
    localStorage.setItem('slaq-cases', JSON.stringify(updatedCases));
    
    setCaseId(id);
    setLastSavedAt(new Date().toLocaleTimeString());
    return id;
  };

  const handleStartRecording = async () => {
    setMicError(null);
    setShowTroubleshooting(false);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Your browser does not support audio recording.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          const text = await GeminiService.transcribeAudio(base64Audio, 'audio/webm');
          if (text) {
             const newLine: TranscriptLine = {
               text: `Customer: ${text}`,
               audioUrl: audioUrl,
               timestamp: new Date().toISOString(),
               role: 'Customer'
             };
             setTranscript(prev => [...prev, newLine]);
          }
        };
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: any) {
      console.error("Error accessing mic:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicError({
          type: 'denied',
          message: "Access Denied: The microphone is blocked. Recording cannot proceed."
        });
        setShowTroubleshooting(true);
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setMicError({
          type: 'notfound',
          message: "No Microphone Found: Please ensure your recording device is connected."
        });
      } else {
        setMicError({
          type: 'other',
          message: `Hardware Error: ${err.message || 'The microphone could not be started.'}`
        });
      }
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handlePlayAudioLine = (url: string, index: number) => {
    if (playingLineIndex === index) {
      audioRef.current?.pause();
      setPlayingLineIndex(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingLineIndex(index);
    audio.play();
    audio.onended = () => setPlayingLineIndex(null);
  };

  const handleAnalyze = async () => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setIsPendingAutoAnalyze(false);
    try {
      const fullTranscript = transcript.map(line => line.text).join("\n");
      const result = await GeminiService.analyzeCase(fullTranscript, notes);
      setAnalysis(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSearch = async (useMaps: boolean) => {
    if (!groundingQuery) return;
    setIsSearching(true);
    try {
        const location = { lat: 37.7749, lng: -122.4194 }; 
        const result = await GeminiService.searchKnowledgeBase(groundingQuery, useMaps, location);
        setGroundingResults(result);
    } catch (e) {
        console.error(e);
    } finally {
        setIsSearching(false);
    }
  };

  const handleTTS = async (text: string) => {
    if (isPlayingTTS) return;
    setIsPlayingTTS(true);
    try {
        const audioData = await GeminiService.generateSpeech(text);
        if (audioData) {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const pcm16 = new Int16Array(audioData);
            const audioBuffer = audioCtx.createBuffer(1, pcm16.length, 24000);
            const channelData = audioBuffer.getChannelData(0);
            for (let i = 0; i < pcm16.length; i++) {
                channelData[i] = pcm16[i] / 32768.0;
            }
            const source = audioCtx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioCtx.destination);
            source.start(0);
            source.onended = () => setIsPlayingTTS(false);
        } else {
            setIsPlayingTTS(false);
        }
    } catch (e) {
        console.error("TTS Playback failed:", e);
        setIsPlayingTTS(false);
    }
  };

  const handleManualSaveDraft = () => {
    const id = performSave(true);
    alert(`Draft saved for ${id}.`);
  };

  const handleSaveClick = () => {
    if (!analysis) return;
    setShowSaveConfirm(true);
  };

  const executeSaveCase = () => {
    const id = performSave(false);
    setShowSaveConfirm(false);
    alert(`Case ${id} resolved and saved!`);
  };

  return (
    <div className="flex h-full bg-slate-50 relative">
      {/* Save Confirmation Modal */}
      {showSaveConfirm && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-96 max-w-full m-4 border border-slate-200 animate-in fade-in zoom-in duration-200">
                <div className="flex items-center gap-3 mb-4 text-slate-900">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-brand-primary">
                        <Save size={20} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold">Save Case?</h3>
                        <p className="text-sm text-slate-500">Confirm resolution details.</p>
                    </div>
                </div>
                <p className="text-sm text-slate-600 mb-6">This will save the current analysis and mark the case as <strong>Resolved</strong>. Are you sure?</p>
                <div className="flex gap-3">
                    <button onClick={() => setShowSaveConfirm(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50">Cancel</button>
                    <button onClick={executeSaveCase} className="flex-1 px-4 py-2 bg-brand-primary text-white rounded-lg font-medium hover:bg-blue-700 transition flex items-center justify-center gap-2"><Check size={16} /> Confirm</button>
                </div>
            </div>
        </div>
      )}

      {/* LEFT: Context & Transcription */}
      <div className="w-1/3 flex flex-col border-r border-slate-200 bg-white shadow-sm z-10 overflow-hidden">
        <div className="p-6 border-b border-slate-200 shrink-0">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{caseId ? `Edit Case ${caseId}` : 'Active Call'}</h2>
              <p className="text-sm text-slate-500">{caseId ? 'Archived Review' : 'Live Interaction'}</p>
            </div>
            {!caseId ? (
                <div className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold animate-pulse">LIVE</div>
            ) : (
                <div className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold">ARCHIVED</div>
            )}
          </div>

          <div className="mb-4">
            <label className="text-xs font-bold text-slate-500 block mb-1 uppercase tracking-wider">Customer Name</label>
            <div className="relative">
                <User size={16} className="absolute left-3 top-2.5 text-slate-400" />
                <input 
                    type="text" 
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-primary outline-none transition-all"
                    placeholder="Identify customer..."
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                />
            </div>
          </div>
          
          <div className="flex flex-col gap-3">
            {!isRecording ? (
              <button 
                onClick={handleStartRecording} 
                disabled={!!micError && micError.type === 'denied'}
                className={`w-full py-2.5 rounded-lg flex items-center justify-center gap-2 font-bold transition-all shadow-sm ${
                    micError && micError.type === 'denied' 
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' 
                    : 'bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.98]'
                }`}
              >
                <Mic size={18} /> Record & Transcribe
              </button>
            ) : (
              <button onClick={handleStopRecording} className="w-full bg-brand-alert text-white py-2.5 rounded-lg flex items-center justify-center gap-2 font-bold hover:bg-red-700 transition active:scale-[0.98] animate-pulse">
                <MicOff size={18} /> Stop Recording
              </button>
            )}

            {micError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 animate-in slide-in-from-top-2 duration-300">
                <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-red-100 text-red-600 rounded-lg shrink-0">
                        <AlertTriangle size={18} />
                    </div>
                    <div className="flex-1">
                        <p className="text-sm font-bold text-red-900">{micError.message}</p>
                        {showTroubleshooting && micError.type === 'denied' && (
                            <div className="mt-3 space-y-2 text-xs text-red-700 leading-relaxed bg-white/50 p-3 rounded-lg border border-red-100">
                                <p className="font-bold flex items-center gap-1"><HelpCircle size={12}/> How to fix:</p>
                                <ul className="list-disc ml-4 space-y-1">
                                    <li>Click the <strong>Lock icon</strong> (🔒) in the browser address bar.</li>
                                    <li>Switch the <strong>Microphone</strong> toggle to <strong>On/Allow</strong>.</li>
                                    <li>Refresh this page to apply changes.</li>
                                </ul>
                            </div>
                        )}
                        <button 
                            onClick={() => { setMicError(null); setShowTroubleshooting(false); }}
                            className="mt-3 text-xs font-bold text-red-600 hover:text-red-800 transition underline underline-offset-2"
                        >
                            Dismiss warning
                        </button>
                    </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30 custom-scrollbar">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Transcription Feed</h3>
            {isRecording && <span className="flex items-center gap-1.5 text-[10px] text-brand-alert font-bold uppercase animate-pulse"><span className="w-1.5 h-1.5 bg-brand-alert rounded-full"></span> Listening</span>}
          </div>
          {transcript.length === 0 && (
             <div className="flex flex-col items-center justify-center h-48 text-slate-300">
                 <MicOff size={32} className="mb-2 opacity-20" />
                 <p className="text-sm italic">No transcript data available.</p>
             </div>
          )}
          {transcript.map((line, i) => (
            <div key={i} className="group bg-white p-4 rounded-2xl border border-slate-200 text-slate-700 text-sm shadow-sm transition-all hover:shadow-md relative flex items-start gap-3 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex-1 leading-relaxed">
                {line.text}
              </div>
              {line.audioUrl && (
                <button 
                  onClick={() => handlePlayAudioLine(line.audioUrl!, i)}
                  className={`p-2 rounded-xl transition-all shadow-sm ${
                    playingLineIndex === i 
                    ? 'bg-brand-primary text-white scale-110 shadow-blue-200' 
                    : 'bg-slate-50 text-slate-400 hover:text-brand-primary border border-slate-100'
                  }`}
                  title="Play segment"
                >
                  {playingLineIndex === i ? <Pause size={14} /> : <Play size={14} />}
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-slate-200 bg-white shrink-0">
          <label className="text-xs font-bold text-slate-500 block mb-2 uppercase tracking-wider">Agent Intelligence Notes</label>
          <textarea
            className="w-full border border-slate-300 rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-primary outline-none h-28 resize-none transition-all placeholder:text-slate-300"
            placeholder="Type context clues or system findings..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>

      {/* MIDDLE: Search & Tools */}
      <div className="w-1/3 flex flex-col border-r border-slate-200 bg-slate-50 overflow-hidden">
         <div className="p-6 shrink-0">
             <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                 <Search size={20} className="text-brand-primary"/> Retrieval Intelligence
             </h2>
             <div className="relative group">
                 <input 
                    type="text" 
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-primary transition-all bg-white"
                    placeholder="Search docs, policies, or locations..."
                    value={groundingQuery}
                    onChange={(e) => setGroundingQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch(false)}
                 />
                 <Search className="absolute left-3 top-3 text-slate-400 group-focus-within:text-brand-primary transition-colors" size={18}/>
             </div>
             <div className="flex gap-2 mt-4">
                 <button 
                    onClick={() => handleSearch(false)}
                    disabled={isSearching || !groundingQuery}
                    className="flex-1 bg-white border border-slate-300 text-slate-700 py-2 rounded-lg text-sm font-bold hover:bg-slate-50 flex justify-center items-center gap-2 transition active:scale-[0.98] disabled:opacity-50"
                 >
                     <Search size={14}/> Google Search
                 </button>
                 <button 
                    onClick={() => handleSearch(true)}
                    disabled={isSearching || !groundingQuery}
                    className="flex-1 bg-white border border-slate-300 text-slate-700 py-2 rounded-lg text-sm font-bold hover:bg-slate-50 flex justify-center items-center gap-2 transition active:scale-[0.98] disabled:opacity-50"
                 >
                     <MapPin size={14}/> Google Maps
                 </button>
             </div>
         </div>

         <div className="flex-1 overflow-y-auto p-6 border-t border-slate-200 custom-scrollbar">
             {isSearching && (
                 <div className="flex flex-col items-center justify-center py-12 gap-4">
                     <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                     <p className="text-sm font-medium text-slate-500">Querying Knowledge Graph...</p>
                 </div>
             )}
             
             {groundingResults && !isSearching && (
                 <div className="space-y-6 animate-in fade-in duration-500">
                     <div className="prose prose-sm text-slate-700 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm leading-relaxed">
                         {groundingResults.text}
                     </div>
                     {groundingResults.groundingChunks && groundingResults.groundingChunks.length > 0 && (
                         <div className="space-y-3">
                             <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Contextual References</h4>
                             <div className="grid grid-cols-1 gap-2">
                                 {groundingResults.groundingChunks.map((chunk, i) => {
                                     const uri = chunk.web?.uri || chunk.maps?.uri;
                                     const title = chunk.web?.title || chunk.maps?.title || "Source Reference";
                                     return (
                                        <a key={i} href={uri} target="_blank" rel="noreferrer" className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl hover:border-brand-primary hover:shadow-md transition-all group active:scale-[0.99]">
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                <div className="p-1.5 bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-brand-primary rounded-lg transition-colors">
                                                    {chunk.maps ? <MapPin size={14}/> : <ExternalLink size={14}/>}
                                                </div>
                                                <span className="text-slate-700 text-xs font-bold truncate group-hover:text-brand-primary">
                                                    {title}
                                                </span>
                                            </div>
                                            <ChevronRight size={14} className="text-slate-300 group-hover:text-brand-primary group-hover:translate-x-0.5 transition-all" />
                                        </a>
                                     )
                                 })}
                             </div>
                         </div>
                     )}
                 </div>
             )}
         </div>
      </div>

      {/* RIGHT: AI Intelligence */}
      <div className="w-1/3 flex flex-col bg-white p-6 overflow-y-auto border-l border-slate-200 custom-scrollbar">
        <div className="flex justify-between items-center mb-6">
            <div className="flex flex-col">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Wand2 className="text-brand-accent" size={20} /> Agent Co-Pilot
              </h2>
              {isPendingAutoAnalyze && !isAnalyzing && (
                <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 font-bold uppercase tracking-tighter">
                  <RefreshCw size={10} className="animate-spin" /> Live Syncing...
                </span>
              )}
            </div>
            <button 
                onClick={handleAnalyze} 
                disabled={isAnalyzing}
                className={`text-xs font-bold px-4 py-2 rounded-full transition-all active:scale-95 disabled:opacity-50 ${
                  isAnalyzing ? 'bg-brand-primary/10 text-brand-primary animate-pulse' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
                {isAnalyzing ? 'Thinking...' : 'Force Analysis'}
            </button>
        </div>

        {(analysis || isAnalyzing) ? (
            <div className={`space-y-6 animate-in slide-in-from-right-4 duration-300 ${isAnalyzing ? 'opacity-50 grayscale-[0.2]' : ''}`}>
                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl transition-all hover:bg-slate-100/50">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Customer Sentiment</p>
                        <div className="flex items-center gap-2">
                            {analysis ? (
                                <div className={`p-1.5 rounded-lg ${
                                    analysis.sentiment.toLowerCase().includes('positive') ? 'bg-green-100 text-green-600' :
                                    analysis.sentiment.toLowerCase().includes('negative') || analysis.sentiment.toLowerCase().includes('frustrated') ? 'bg-red-100 text-red-600' :
                                    'bg-blue-100 text-brand-primary'
                                }`}>
                                    {analysis.sentiment.toLowerCase().includes('positive') ? <Smile size={20} /> : 
                                     analysis.sentiment.toLowerCase().includes('negative') || analysis.sentiment.toLowerCase().includes('frustrated') ? <Frown size={20} /> : <Meh size={20} />}
                                </div>
                            ) : <div className="w-8 h-8 bg-slate-200 rounded-lg animate-pulse" />}
                            <p className="font-extrabold text-slate-800 text-sm tracking-tight">{analysis?.sentiment || 'Detecting...'}</p>
                        </div>
                    </div>
                    <div className={`border p-4 rounded-2xl transition-all ${
                        !analysis ? 'bg-slate-50 border-slate-200' :
                        analysis.priority.toLowerCase() === 'critical' ? 'bg-red-50 border-red-200 text-red-700' :
                        analysis.priority.toLowerCase() === 'high' ? 'bg-orange-50 border-orange-200 text-orange-700' :
                        'bg-blue-50 border-blue-200 text-blue-700'
                    }`}>
                        <p className="text-[10px] font-bold opacity-60 uppercase tracking-widest mb-3">Priority Level</p>
                        <div className="flex items-center gap-2">
                            <Zap size={20} className={analysis?.priority.toLowerCase() === 'critical' ? 'animate-bounce' : ''}/>
                            <p className="font-extrabold text-sm tracking-tight">{analysis?.priority || 'Triaging...'}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 shadow-sm">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.1em] mb-3 flex items-center gap-2">
                        <ClipboardList size={14} className="text-slate-400" /> AI Case Summary
                    </h3>
                    <div className="text-sm text-slate-700 leading-relaxed font-medium">
                        {analysis?.summary || 'Generating concise case summary...'}
                    </div>
                </div>

                <div className="bg-white border-2 border-brand-accent/20 rounded-3xl overflow-hidden shadow-sm transition-all hover:shadow-md group">
                    <div className="bg-brand-accent/5 px-5 py-4 flex justify-between items-center border-b border-brand-accent/10">
                         <div className="flex items-center gap-2">
                            <Zap size={18} className="text-brand-accent" />
                            <h3 className="font-black text-slate-900 text-xs uppercase tracking-[0.1em]">Recommended Path</h3>
                         </div>
                         <div className="flex items-center gap-1.5">
                            <button 
                                onClick={() => analysis && handleTTS(analysis.suggestedAction)} 
                                disabled={isPlayingTTS || !analysis}
                                className="p-2 hover:bg-white rounded-xl transition-all text-brand-primary disabled:opacity-30 active:scale-90"
                                title="Hear instruction"
                            >
                                {isPlayingTTS ? <Volume2 size={18} className="animate-pulse"/> : <Volume2 size={18}/>}
                            </button>
                            <button 
                                onClick={() => { if(analysis) { navigator.clipboard.writeText(analysis.suggestedAction); setCopySuccess(true); setTimeout(() => setCopySuccess(false), 2000); }}} 
                                disabled={!analysis}
                                className="p-2 hover:bg-white rounded-xl transition-all text-slate-400 hover:text-brand-primary disabled:opacity-30 active:scale-90"
                                title="Copy instruction"
                            >
                                {copySuccess ? <Check size={18} className="text-green-500" /> : <Copy size={18}/>}
                            </button>
                         </div>
                    </div>
                    <div className="p-6">
                        <div className="text-sm text-slate-700 leading-relaxed font-semibold italic">
                            {analysis?.suggestedAction || 'Generating optimal resolution steps based on context...'}
                        </div>
                    </div>
                </div>

                <div className={`rounded-2xl border shadow-sm transition-all overflow-hidden ${
                    !analysis ? 'bg-slate-50 border-slate-200' :
                    analysis.complianceCheck ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
                }`}>
                    <div className="flex items-start gap-4 p-5">
                        <div className={`p-3 rounded-xl shadow-sm ${
                            !analysis ? 'bg-slate-200 text-slate-400' :
                            analysis.complianceCheck ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                        }`}>
                            {!analysis ? <ShieldCheck size={24}/> : analysis.complianceCheck ? <ShieldCheck size={24}/> : <ShieldAlert size={24}/>}
                        </div>
                        <div className="flex-1">
                            <div className="flex justify-between items-center mb-1">
                                <h4 className={`font-black text-xs uppercase tracking-widest ${
                                    !analysis ? 'text-slate-400' :
                                    analysis.complianceCheck ? 'text-emerald-800' : 'text-rose-800'
                                }`}>Compliance Protocol</h4>
                                {analysis && (
                                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-full ${
                                      analysis.complianceCheck ? 'bg-emerald-200/50 text-emerald-800' : 'bg-rose-200/50 text-rose-800'
                                  }`}>
                                      {analysis.complianceCheck ? 'CLEAR' : 'FLAGGED'}
                                  </span>
                                )}
                            </div>
                            <p className={`text-xs leading-relaxed font-medium ${
                                !analysis ? 'text-slate-400' :
                                analysis.complianceCheck ? 'text-emerald-700' : 'text-rose-700'
                            }`}>
                                {analysis?.complianceNotes || 'Monitoring for policy adherence...'}
                            </p>
                        </div>
                    </div>
                </div>
                
                <div className="pt-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                        <History size={12} />
                        {lastSavedAt ? `Auto-saved at ${lastSavedAt}` : 'Not saved yet'}
                      </div>
                    </div>
                    <div className="flex gap-3">
                        <button 
                            onClick={handleManualSaveDraft}
                            className="flex-1 bg-white text-slate-600 border border-slate-200 py-3.5 rounded-2xl text-sm font-black hover:bg-slate-50 transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-sm"
                        >
                            <File size={18} /> Save Draft
                        </button>
                        <button 
                            onClick={() => setShowSaveConfirm(true)}
                            disabled={!analysis}
                            className="flex-[2] bg-slate-900 text-white py-3.5 rounded-2xl text-sm font-black hover:bg-slate-800 transition-all active:scale-[0.98] shadow-lg shadow-slate-900/20 flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            <Save size={20} /> Resolve Case
                        </button>
                    </div>
                </div>
            </div>
        ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 bg-slate-50/50 rounded-3xl border-2 border-dashed border-slate-200 m-2 p-8 text-center">
                <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center shadow-md mb-6 animate-pulse">
                    <Wand2 size={40} className="text-slate-200" />
                </div>
                <h3 className="text-sm font-black text-slate-600 uppercase tracking-widest mb-2">Ghost in the Machine</h3>
                <p className="text-[11px] text-slate-400 leading-relaxed px-4">Co-Pilot is awaiting data. Start recording a call or inputting notes to trigger active intelligence.</p>
                <button 
                    onClick={handleAnalyze}
                    className="mt-8 px-8 py-2.5 bg-white border border-slate-200 rounded-full text-xs font-black text-slate-600 hover:border-brand-primary hover:text-brand-primary transition-all shadow-sm active:scale-95"
                >
                    Trigger Analysis
                </button>
            </div>
        )}
      </div>
    </div>
  );
};

export default ActiveCase;
