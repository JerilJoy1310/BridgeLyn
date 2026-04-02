import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, FileVideo, Mic, Volume2, Sparkles, Loader2, X, Play, Pause, FileText, Search, Brain } from 'lucide-react';
import { analyzeMedia, transcribeAudio, generateTTS } from '../lib/gemini';
import ReactMarkdown from 'react-markdown';
import { auth, signInWithGoogle } from '../firebase';

type AnalysisType = 'image' | 'video' | 'audio' | 'tts';

export default function MediaAnalysis() {
  const [activeType, setActiveType] = useState<AnalysisType>('image');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setResult(null);
    }
  };

  const handleProcess = async () => {
    if (!prompt.trim() && activeType !== 'audio') return;

    // Check for authentication
    if (!auth.currentUser) {
      try {
        await signInWithGoogle();
        return;
      } catch (error) {
        console.error("Login failed:", error);
        return;
      }
    }

    // Check for API key for multimodal analysis (only in AI Studio)
    if (activeType === 'image' || activeType === 'video') {
      const aistudio = (window as any).aistudio;
      if (aistudio) {
        const hasKey = await aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await aistudio.openSelectKey();
          return;
        }
      }
    }

    setIsProcessing(true);
    setResult(null);

    try {
      window.open('https://gemini.google.com/', '_blank');
    } catch (error) {
      console.error("Redirect error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const startRecording = async () => {
    // Check for authentication
    if (!auth.currentUser) {
      try {
        await signInWithGoogle();
        return;
      } catch (error) {
        console.error("Login failed:", error);
        return;
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (e) => {
        audioChunks.current.push(e.data);
      };

      mediaRecorder.current.onstop = async () => {
        const audioBlob = new Blob(audioChunks.current, { type: 'audio/wav' });
        setIsProcessing(true);
        try {
          const transcription = await transcribeAudio(audioBlob);
          setResult(transcription);
        } catch (error) {
          console.error("Transcription error:", error);
        } finally {
          setIsProcessing(false);
        }
      };

      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error("Microphone error:", error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current) {
      mediaRecorder.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <section className="py-16 px-6 bg-[#020617]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 tracking-tight font-display">Media Intelligence</h2>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto font-medium leading-relaxed">
            Analyze documents, videos, and audio with Bridgelyn's multimodal capabilities.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 md:gap-12">
          {/* Sidebar Tools */}
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 md:gap-4">
            {[
              { id: 'image', icon: Upload, label: 'Image Analysis', desc: 'Scan resumes, certificates, or project screenshots.' },
              { id: 'video', icon: FileVideo, label: 'Video Understanding', desc: 'Summarize lectures, demos, or interview recordings.' },
              { id: 'audio', icon: Mic, label: 'Audio Transcription', desc: 'Convert voice notes or interviews to text.' },
              { id: 'tts', icon: Volume2, label: 'Text to Speech', desc: 'Listen to your applications or feedback.' },
            ].map((tool, i) => (
              <motion.button
                key={tool.id}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                onClick={() => { window.open('https://gemini.google.com/', '_blank'); }}
                className={`w-full p-3 md:p-4 rounded-xl md:rounded-2xl text-left transition-all flex items-start gap-3 border ${activeType === tool.id ? 'bg-blue-600/10 border-blue-500/50 shadow-2xl shadow-blue-500/10' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}
              >
                <div className={`w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center flex-shrink-0 ${activeType === tool.id ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
                  <tool.icon className="w-4 h-4 md:w-5 md:h-5" />
                </div>
                <div>
                  <h4 className={`font-bold text-sm md:text-base ${activeType === tool.id ? 'text-white' : 'text-slate-300'}`}>{tool.label}</h4>
                  <p className="text-[10px] md:text-xs text-slate-500 leading-relaxed font-medium line-clamp-2">{tool.desc}</p>
                </div>
              </motion.button>
            ))}
          </div>

          {/* Main Interface */}
          <div className="lg:col-span-8 bg-slate-900/50 p-6 md:p-12 rounded-[24px] md:rounded-[48px] border border-white/5 shadow-2xl flex flex-col backdrop-blur-xl">
            <div className="space-y-6 md:space-y-10 flex-grow">
              {/* File Upload */}
              {(activeType === 'image' || activeType === 'video') && (
                <div className="space-y-3 md:space-y-4">
                  <label className="text-[10px] md:text-sm font-bold text-slate-500 uppercase tracking-widest">Upload {activeType}</label>
                  <div className="relative h-40 md:h-72 rounded-xl md:rounded-3xl border-2 border-dashed border-white/10 bg-white/5 flex flex-col items-center justify-center overflow-hidden group hover:border-blue-500/50 transition-all">
                    {preview ? (
                      <>
                        {activeType === 'image' ? (
                          <img src={preview} alt="Preview" className="w-full h-full object-contain" />
                        ) : (
                          <video src={preview} className="w-full h-full object-contain" />
                        )}
                        <button 
                          onClick={() => { setFile(null); setPreview(null); }}
                          className="absolute top-2 md:top-4 right-2 md:right-4 w-8 h-8 md:w-12 md:h-12 rounded-full bg-red-500 text-white flex items-center justify-center shadow-2xl hover:scale-110 transition-transform"
                        >
                          <X className="w-4 h-4 md:w-6 md:h-6" />
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="w-12 h-12 md:w-20 md:h-20 rounded-full bg-white/5 flex items-center justify-center mb-3 md:mb-6 group-hover:bg-blue-600/20 transition-colors">
                          <Upload className="w-6 h-6 md:w-10 md:h-10 text-slate-500 group-hover:text-blue-400 transition-colors" />
                        </div>
                        <p className="text-slate-400 font-bold text-sm md:text-lg">Click or drag to upload</p>
                        <p className="text-slate-600 text-[10px] mt-1">Maximum file size: 10MB</p>
                        <input 
                          type="file" 
                          accept={activeType === 'image' ? 'image/*' : 'video/*'} 
                          onChange={handleFileChange}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Audio Recording */}
              {activeType === 'audio' && (
                <div className="flex flex-col items-center justify-center py-6 md:py-16 space-y-4 md:space-y-8">
                  <div className="relative">
                    {isRecording && (
                      <motion.div 
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1.5, opacity: 0 }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="absolute inset-0 bg-red-500/20 rounded-full"
                      />
                    )}
                    <button
                      onClick={isRecording ? stopRecording : startRecording}
                      className={`relative w-20 h-20 md:w-32 md:h-32 rounded-full flex items-center justify-center shadow-2xl transition-all z-10 ${isRecording ? 'bg-red-500 text-white' : 'bg-blue-600 text-white hover:scale-110 hover:shadow-blue-600/20'}`}
                    >
                      {isRecording ? <X className="w-6 h-6 md:w-10 md:h-10" /> : <Mic className="w-6 h-6 md:w-10 md:h-10" />}
                    </button>
                  </div>
                  <div className="text-center">
                    <p className="text-lg md:text-2xl font-bold text-white mb-1 md:mb-2">
                      {isRecording ? 'Recording...' : 'Voice Transcription'}
                    </p>
                    <p className="text-xs md:text-base text-slate-500 font-medium">
                      {isRecording ? 'Click the button to stop and analyze' : 'Click to start recording your thoughts'}
                    </p>
                  </div>
                </div>
              )}

              {/* Prompt Input */}
              {activeType !== 'audio' && (
                <div className="space-y-3 md:space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 md:gap-4">
                    <label className="text-[10px] md:text-sm font-bold text-slate-500 uppercase tracking-widest">
                      {activeType === 'tts' ? 'Text to Convert' : 'Analysis Prompt'}
                    </label>
                    <div className="flex flex-wrap gap-1.5 md:gap-2">
                      {[
                        { type: 'image', ideas: ['Summarize this resume', 'Analyze this certificate', 'Extract text from image'] },
                        { type: 'video', ideas: ['Summarize this lecture', 'Extract key takeaways', 'Analyze speaker sentiment'] },
                        { type: 'tts', ideas: ['Read my application aloud', 'Professional feedback voice', 'Narrate my portfolio'] },
                      ].find(t => t.type === activeType)?.ideas.map((idea, i) => (
                        <button
                          key={i}
                          onClick={() => setPrompt(idea)}
                          className="text-[8px] md:text-[10px] px-2 md:px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-all"
                        >
                          {idea}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={4}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={activeType === 'tts' ? 'Enter text to convert to speech...' : 'What should AI analyze in this file?'}
                    className="w-full px-4 md:px-8 py-4 md:py-6 rounded-xl md:rounded-3xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-base md:text-xl resize-none text-white placeholder:text-slate-600"
                  />
                </div>
              )}

              {/* Process Button */}
              {activeType !== 'audio' && (
                <button
                  onClick={handleProcess}
                  disabled={isProcessing || (!prompt.trim() && activeType === 'tts') || (!file && (activeType === 'image' || activeType === 'video'))}
                  className="w-full py-4 md:py-6 rounded-xl md:rounded-3xl bg-blue-600 text-white font-bold text-lg md:text-2xl hover:bg-blue-500 transition-all shadow-2xl shadow-blue-600/20 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-5 h-5 md:w-8 md:h-8 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 md:w-8 md:h-8" />
                      <span>Open AI Assistant</span>
                    </>
                  )}
                </button>
              )}

              {/* Result Display removed as it now redirects to Gemini */}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
