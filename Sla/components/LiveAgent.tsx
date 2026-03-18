import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Power, AlertTriangle, X, Settings } from 'lucide-react';
import { connectLiveAgent } from '../services/geminiService';

const LiveAgent: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [volume, setVolume] = useState(0);
  const [transcriptions, setTranscriptions] = useState<{text: string, isUser: boolean}[]>([]);
  const [micError, setMicError] = useState<string | null>(null);
  
  // Refs for audio handling
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sessionRef = useRef<any>(null); 
  const scrollRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcriptions]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      handleDisconnect();
    };
  }, []);

  const startSession = async () => {
    setMicError(null);
    setIsConnecting(true);
    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error("Your browser does not support audio recording.");
        }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        const inputCtx = new (window.AudioContext || window.webkitAudioContext)();
        audioContextRef.current = inputCtx;
        const source = inputCtx.createMediaStreamSource(stream);
        inputSourceRef.current = source;
        
        const analyser = inputCtx.createAnalyser();
        source.connect(analyser);
        analyser.fftSize = 256;
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const updateVolume = () => {
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for(let i=0; i<bufferLength; i++) { sum += dataArray[i]; }
            setVolume(sum / bufferLength);
            requestRef.current = requestAnimationFrame(updateVolume);
        };
        updateVolume();

        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;
        
        source.connect(processor);
        processor.connect(inputCtx.destination);

        const createBlob = (data: Float32Array) => {
             const l = data.length;
             const int16 = new Int16Array(l);
             for (let i = 0; i < l; i++) {
                 int16[i] = data[i] * 32768;
             }
             let binary = '';
             const bytes = new Uint8Array(int16.buffer);
             const len = bytes.byteLength;
             for (let i = 0; i < len; i++) {
                binary += String.fromCharCode(bytes[i]);
             }
             const base64 = btoa(binary);

             return {
                 data: base64,
                 mimeType: 'audio/pcm;rate=' + inputCtx.sampleRate
             };
        };

        const { sessionPromise, outputAudioContext } = await connectLiveAgent(
            (audioBuffer) => {
                const source = outputAudioContext.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputAudioContext.destination);
                source.start();
            },
            (text, isUser) => {
                setTranscriptions(prev => [...prev, {text, isUser}]);
            },
            () => {
                handleDisconnect();
            }
        );

        sessionPromise.then(session => {
             sessionRef.current = session;
             setIsConnected(true);
             setIsConnecting(false);
        }).catch(err => {
            console.error("Session failed:", err);
            setMicError("Failed to connect to Gemini Live service.");
            handleDisconnect();
        });

        processor.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            const blob = createBlob(inputData);
            if(sessionRef.current) {
                sessionRef.current.sendRealtimeInput({ media: blob });
            }
        };

    } catch (err: any) {
        console.error("Failed to start live session", err);
        setIsConnecting(false);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setMicError("Microphone access was denied. Please check your browser settings and allow microphone access for this site.");
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setMicError("No microphone was found. Please connect a microphone and try again.");
        } else {
          setMicError(`Microphone access failed: ${err.message || 'Unknown error'}`);
        }
    }
  };

  const handleDisconnect = () => {
      setIsConnected(false);
      setIsConnecting(false);
      if(processorRef.current) processorRef.current.disconnect();
      if(inputSourceRef.current) {
        inputSourceRef.current.mediaStream.getTracks().forEach(track => track.stop());
        inputSourceRef.current.disconnect();
      }
      if(audioContextRef.current) audioContextRef.current.close().catch(() => {});
      if(requestRef.current) cancelAnimationFrame(requestRef.current);
      sessionRef.current = null;
      setVolume(0);
  };

  const toggleConnection = () => {
      if(isConnected || isConnecting) handleDisconnect();
      else startSession();
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white relative overflow-hidden">
        {/* Abstract Background Animation */}
        <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
             <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-blue-500 blur-[100px] transition-transform duration-100 ease-out`} style={{ transform: `translate(-50%, -50%) scale(${1 + volume/50})` }}></div>
             <div className="absolute top-1/3 left-1/3 w-64 h-64 rounded-full bg-teal-500 blur-[80px]"></div>
        </div>

        <div className="relative z-10 flex flex-col h-full p-8 max-w-4xl mx-auto w-full">
            <header className="flex justify-between items-center mb-8 border-b border-slate-700 pb-6">
                <div>
                    <h2 className="text-3xl font-light tracking-wide">AI Supervisor <span className="font-bold text-blue-400">Live</span></h2>
                    <p className="text-slate-400 mt-1">Real-time voice coaching and decision support.</p>
                </div>
                <div className={`px-4 py-2 rounded-full border flex items-center gap-2 ${isConnected ? 'border-green-500/50 bg-green-500/10 text-green-400' : 'border-slate-600 bg-slate-800 text-slate-400'}`}>
                    <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-slate-500'}`}></div>
                    {isConnected ? 'Connected' : isConnecting ? 'Connecting...' : 'Offline'}
                </div>
            </header>

            {/* Error Banner */}
            {micError && (
              <div className="mb-6 bg-red-900/40 border border-red-500/50 rounded-xl p-4 flex items-start gap-4 animate-in slide-in-from-top duration-300">
                <div className="bg-red-500/20 p-2 rounded-lg">
                  <AlertTriangle size={24} className="text-red-400" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-red-200">Microphone Access Error</h4>
                  <p className="text-sm text-red-300 mt-1">{micError}</p>
                  <div className="mt-3 flex gap-3">
                    <button 
                      onClick={() => { setMicError(null); startSession(); }}
                      className="text-xs bg-red-500 hover:bg-red-400 text-white px-3 py-1.5 rounded-md font-bold transition"
                    >
                      Retry Connection
                    </button>
                    <button 
                      onClick={() => setMicError(null)}
                      className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-md font-bold transition flex items-center gap-1"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
                <button onClick={() => setMicError(null)} className="text-red-400/50 hover:text-red-400">
                  <X size={20} />
                </button>
              </div>
            )}

            {/* Conversation Area */}
            <div className="flex-1 overflow-y-auto mb-8 space-y-6 pr-4 custom-scrollbar" ref={scrollRef}>
                {transcriptions.length === 0 && !isConnected && !isConnecting && (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500">
                        <div className="w-24 h-24 rounded-full bg-slate-800/50 flex items-center justify-center mb-6">
                          <Volume2 size={48} className="opacity-20"/>
                        </div>
                        <p className="text-lg font-light text-slate-400">Your AI Supervisor is ready to assist.</p>
                        <p className="text-sm text-slate-600 mt-2 max-w-sm text-center">Click the microphone below to start a live voice session for real-time coaching.</p>
                    </div>
                )}
                {isConnecting && transcriptions.length === 0 && (
                   <div className="h-full flex flex-col items-center justify-center">
                      <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                      <p className="mt-4 text-slate-400 animate-pulse">Initializing Live Session...</p>
                   </div>
                )}
                {transcriptions.map((t, i) => (
                    <div key={i} className={`flex ${t.isUser ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                        <div className={`max-w-[80%] p-4 rounded-2xl ${t.isUser ? 'bg-blue-600 text-white rounded-br-sm shadow-lg shadow-blue-900/20' : 'bg-slate-800 text-slate-200 rounded-bl-sm shadow-lg shadow-black/20'}`}>
                            <p className="text-lg leading-relaxed">{t.text}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Controls */}
            <div className="flex flex-col items-center py-6">
                <button 
                    onClick={toggleConnection}
                    disabled={isConnecting}
                    className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl relative group ${
                        isConnecting ? 'bg-slate-700 cursor-not-allowed' :
                        isConnected 
                        ? 'bg-red-500 hover:bg-red-600 scale-110 shadow-red-900/50' 
                        : 'bg-blue-600 hover:bg-blue-500 hover:scale-105 shadow-blue-900/50'
                    }`}
                >
                    {isConnected ? (
                      <>
                        <MicOff size={40} />
                        <span className="absolute -top-12 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">DISCONNECT</span>
                      </>
                    ) : isConnecting ? (
                      <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Mic size={40} />
                        <span className="absolute -top-12 bg-blue-600 text-white text-[10px] font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">START SESSION</span>
                      </>
                    )}
                </button>
                
                <div className="mt-6 flex flex-col items-center">
                  <div className="h-1.5 w-48 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-400 transition-all duration-75"
                      style={{ width: `${Math.min(100, volume * 1.5)}%` }}
                    ></div>
                  </div>
                  <p className="text-center text-slate-500 text-xs font-bold uppercase tracking-widest mt-3">
                      {isConnected ? 'Supervisor is Listening' : isConnecting ? 'Waking up Supervisor...' : 'Tap to start conversation'}
                  </p>
                </div>
            </div>
        </div>
    </div>
  );
};

export default LiveAgent;