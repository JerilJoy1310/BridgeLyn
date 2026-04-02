import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Volume2, VolumeX, Sparkles, X, MessageSquare, Bot, User, Brain, Loader2, Play } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";

export default function LiveVoice() {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [transcription, setTranscription] = useState<{ role: string; text: string }[]>([]);
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nextStartTimeRef = useRef<number>(0);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcription]);

  const startSession = async () => {
    // Check for API key for Live session
    const hasKey = await (window as any).aistudio?.hasSelectedApiKey();
    if (!hasKey) {
      await (window as any).aistudio?.openSelectKey();
      return;
    }

    // Create a fresh instance of GoogleGenAI to ensure it uses the most current key
    const studioKey = typeof process !== 'undefined' && (process.env as any)?.API_KEY;
    const currentApiKey = studioKey || process.env.GEMINI_API_KEY || "";
    const ai = new GoogleGenAI({ apiKey: currentApiKey });

    setIsConnecting(true);
    setTranscription([]);
    nextStartTimeRef.current = 0;

    try {
      // 1. Setup Audio Context
      audioContextRef.current = new AudioContext({ sampleRate: 16000 });
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const source = audioContextRef.current.createMediaStreamSource(streamRef.current);
      const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
      
      source.connect(processor);
      processor.connect(audioContextRef.current.destination);

      // 2. Connect to Live API
      sessionRef.current = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setIsConnecting(false);
            console.log("Live session opened");
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle audio output
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              playAudio(base64Audio);
            }

            // Handle transcription
            const text = message.serverContent?.modelTurn?.parts[0]?.text;
            if (text) {
              setTranscription(prev => [...prev, { role: 'model', text }]);
            }

            // Handle interruption
            if (message.serverContent?.interrupted) {
              nextStartTimeRef.current = 0;
            }
          },
          onclose: () => {
            stopSession();
          },
          onerror: (error) => {
            console.error("Live session error:", error);
            stopSession();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: "You are Bridgelyn AI, a real-time career mentor. Speak naturally and concisely.",
        },
      });

      // 3. Send audio data
      processor.onaudioprocess = (e) => {
        if (isMuted || !sessionRef.current) return;
        const inputData = e.inputBuffer.getChannelData(0);
        const pcmData = floatTo16BitPCM(inputData);
        const base64Data = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
        
        sessionRef.current.sendRealtimeInput({
          audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
        });
      };

    } catch (error) {
      console.error("Failed to start live session:", error);
      stopSession();
    }
  };

  const stopSession = () => {
    if (sessionRef.current) sessionRef.current.close();
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (audioContextRef.current) audioContextRef.current.close();
    
    setIsActive(false);
    setIsConnecting(false);
    sessionRef.current = null;
  };

  const playAudio = async (base64Data: string) => {
    if (!audioContextRef.current) return;
    
    const binary = atob(base64Data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    
    // Convert 16-bit PCM to Float32
    const int16Array = new Int16Array(bytes.buffer);
    const float32Array = new Float32Array(int16Array.length);
    for (let i = 0; i < int16Array.length; i++) {
      float32Array[i] = int16Array[i] / 32768;
    }

    const audioBuffer = audioContextRef.current.createBuffer(1, float32Array.length, 16000);
    audioBuffer.getChannelData(0).set(float32Array);

    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);

    const currentTime = audioContextRef.current.currentTime;
    if (nextStartTimeRef.current < currentTime) {
      nextStartTimeRef.current = currentTime;
    }
    
    source.start(nextStartTimeRef.current);
    nextStartTimeRef.current += audioBuffer.duration;
  };

  const floatTo16BitPCM = (input: Float32Array) => {
    const output = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      output[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return output;
  };

  return (
    <section className="py-16 px-6 bg-[#020617] text-white rounded-[80px] mx-6 my-12 overflow-hidden relative border border-white/5 shadow-2xl">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.15),transparent_70%)]" />
      
      <div className="max-w-4xl mx-auto text-center relative z-10">
        <h2 className="text-5xl md:text-6xl font-bold mb-6 tracking-tight font-display">Live Voice Mentor</h2>
        <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto font-medium leading-relaxed">
          Experience real-time, low-latency career guidance. Practice your pitch, prepare for interviews, and get instant feedback from our advanced AI mentor.
        </p>

        <div className="flex flex-col items-center gap-16">
          {/* Visualizer / Status */}
          <div className="relative w-80 h-80 flex items-center justify-center">
            <AnimatePresence>
              {isActive && (
                <>
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: [1, 1.4, 1], opacity: 0.3 }}
                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                    className="absolute inset-0 bg-blue-500/20 rounded-full blur-3xl"
                  />
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: [1, 1.2, 1], opacity: 0.5 }}
                    transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut", delay: 0.5 }}
                    className="absolute inset-0 bg-blue-400/10 rounded-full blur-2xl"
                  />
                </>
              )}
            </AnimatePresence>
            <div className={`w-56 h-56 rounded-full flex items-center justify-center shadow-2xl transition-all duration-700 relative z-10 ${isActive ? 'bg-blue-600 scale-110 shadow-blue-600/40' : 'bg-white/5 border border-white/10'}`}>
              {isConnecting ? (
                <Loader2 className="w-20 h-20 animate-spin text-white" />
              ) : isActive ? (
                <Sparkles className="w-20 h-20 text-white animate-pulse" />
              ) : (
                <Mic className="w-20 h-20 text-white/20" />
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col items-center gap-8">
            {!isActive ? (
              <button
                onClick={startSession}
                disabled={isConnecting}
                className="px-16 py-8 rounded-[32px] bg-white text-slate-900 font-bold text-2xl hover:bg-slate-100 transition-all shadow-2xl shadow-white/10 flex items-center gap-4 active:scale-95 disabled:opacity-50"
              >
                <Play className="w-10 h-10 fill-current" /> Start Mentorship Session
              </button>
            ) : (
              <div className="flex items-center gap-6">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className={`w-24 h-24 rounded-3xl flex items-center justify-center transition-all border ${isMuted ? 'bg-red-500/20 border-red-500/50 text-red-500' : 'bg-white/5 border-white/10 text-white hover:bg-white/10'}`}
                >
                  {isMuted ? <MicOff className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
                </button>
                <button
                  onClick={stopSession}
                  className="px-16 py-8 rounded-[32px] bg-red-500 text-white font-bold text-2xl hover:bg-red-600 transition-all shadow-2xl shadow-red-500/20 flex items-center gap-4 active:scale-95"
                >
                  <X className="w-10 h-10" /> End Session
                </button>
              </div>
            )}
            <p className="text-slate-500 font-bold tracking-widest uppercase text-xs">
              Powered by Gemini 3.1 Flash Live
            </p>
          </div>

          {/* Transcription */}
          {transcription.length > 0 && (
            <div ref={scrollRef} className="w-full max-h-80 overflow-y-auto p-10 rounded-[48px] bg-white/5 border border-white/10 backdrop-blur-xl text-left space-y-8 shadow-2xl">
              {transcription.map((msg, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={i} 
                  className={`flex gap-6 ${msg.role === 'model' ? 'text-blue-400' : 'text-slate-200'}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${msg.role === 'model' ? 'bg-blue-600/20 text-blue-400' : 'bg-white/10 text-slate-400'}`}>
                    {msg.role === 'model' ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
                  </div>
                  <p className="text-xl font-medium leading-relaxed">{msg.text}</p>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
