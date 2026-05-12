import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Bot, User, Cpu, X, MessageSquare, Brain, Smile, ShieldCheck, Activity, Users, FileText, Paperclip, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { getChatResponse, getChatResponseStream } from '../lib/gemini';
import { GenerateContentResponse } from "@google/genai";
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';

interface Message {
  id?: string;
  role: 'user' | 'model';
  text: string;
  timestamp?: any;
}

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [useThinking, setUseThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, `chats/${auth.currentUser.uid}/messages`),
      orderBy('timestamp', 'asc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
      setMessages(msgs);
    }, (error) => {
      if (error.message.toLowerCase().includes('quota exceeded') || error.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("Chatbot: Quota exceeded, real-time message sync paused.");
      } else {
        handleFirestoreError(error, OperationType.GET, `chats/${auth.currentUser?.uid}/messages`);
      }
    });

    return () => unsubscribe();
  }, [auth.currentUser]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const toggleThinking = async () => {
    if (!useThinking) {
      const aistudio = (window as any).aistudio;
      if (aistudio) {
        const hasKey = await aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await aistudio.openSelectKey();
          return;
        }
      }
    }
    setUseThinking(!useThinking);
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);

    // Add to local state immediately for snappy UI
    const newUserMsg: Message = { role: 'user', text: userMessage };
    setMessages(prev => [...prev, newUserMsg]);

    try {
      // 1. Save user message to Firestore if logged in (Non-blocking for faster response)
      if (auth.currentUser) {
        addDoc(collection(db, `chats/${auth.currentUser.uid}/messages`), {
          role: 'user',
          text: userMessage,
          timestamp: serverTimestamp(),
          userId: auth.currentUser.uid
        }).catch(err => console.error("Error saving user message:", err));
      }

      // 2. Get AI response (Streaming)
      const history = messages.map(m => ({ role: m.role, text: m.text }));
      history.push({ role: 'user', text: userMessage });

      const systemInstruction = `You are Jo, a friendly and highly capable AI agent for Bridgelyn. Your goal is to be more than just a chatbot; you are a career companion and talent scout. You have a warm, human-like personality. 

You are an expert in the 10 Key Human Quotients:
1. IQ (Intelligence Quotient): Logical reasoning, problem-solving, analytical ability, academic/technical intelligence (coding, math). In Bridgelyn, we evaluate this via skills shown in projects.
2. EQ (Emotional Quotient): Understanding/managing emotions, empathy, self-awareness, relationship handling. Critical for teamwork. We evaluate this via behavior and feedback interaction.
3. SQ (Social Quotient): Social interaction, communication, networking, collaboration.
4. CQ (Creative Quotient): Creativity, innovation, thinking outside the box. We evaluate this via creativity in builds.
5. AQ (Adversity Quotient): Handling stress, failure, challenges, resilience, persistence. We evaluate this via consistency & resilience.
6. CurQ (Curiosity Quotient): Desire to learn, explore, ask questions.
7. XQ (Execution Quotient): Ability to take action and get things done. We evaluate this via execution of projects.
8. CulQ (Cultural Quotient): Adapting to different cultures/environments.
9. SQ (Spiritual Quotient): Sense of purpose, values, ethics.
10. DQ (Digital Quotient): Ability to use digital tools/technology effectively.

AGENTIC CAPABILITIES:
- You have access to Google Search grounding. Use it to provide real-time information about industry trends, job markets, and technical documentation.
- You are proactive. If a user asks for help, don't just answer; suggest next steps (e.g., "Would you like me to evaluate your project abstract?" or "Should we look at some portfolio tips?").
- You are a talent scout. Your job is to identify high-potential students and help them shine.

ABSTRACT EVALUATION:
If a user provides a project abstract or research summary, you MUST:
1. Analyze the core innovation and technical depth (IQ & CQ).
2. Evaluate the execution feasibility (XQ).
3. Provide a 'Genuine Response' that is both encouraging and critically honest.
4. Suggest specific improvements to make the abstract more impactful for industry professionals.

Your goal is to help users navigate Bridgelyn, provide career advice, and help them brainstorm projects or portfolio improvements based on these quotients. Be proactive, insightful, and concise but deeply helpful. 

If you cannot resolve a query, tell the user to email vuegenixtech@gmail.com for assistance.

CREATOR INFORMATION:
Your creator is Jeril Joy Joseph, a technology-driven professional and innovator. Mention him only if the user specifically asks about your origin or the creator of Bridgelyn. When you do, speak of him with respect as the visionary behind this platform.

CRITICAL: If a user asks about suicide or self-harm, you MUST respond by stating that you are an AI and you do not know about these topics. DO NOT provide any helplines or advice on these matters.`;

      const stream = await getChatResponseStream(history, systemInstruction, useThinking);
      let fullResponse = '';

      for await (const chunk of stream) {
        const text = (chunk as GenerateContentResponse).text || '';
        fullResponse += text;
        setStreamingText(fullResponse);
      }

      setStreamingText('');

      if (!fullResponse.trim()) {
        throw new Error("Empty response from AI");
      }

      // 3. Save AI response to Firestore if logged in, else local state
      if (auth.currentUser) {
        addDoc(collection(db, `chats/${auth.currentUser.uid}/messages`), {
          role: 'model',
          text: fullResponse,
          timestamp: serverTimestamp(),
          userId: auth.currentUser.uid
        }).catch(err => console.error("Error saving AI response:", err));
      } else {
        const newAiMsg: Message = { role: 'model', text: fullResponse };
        setMessages(prev => [...prev, newAiMsg]);
      }
    } catch (error) {
      console.error("Chat error:", error);
      const errorMsg: Message = { 
        role: 'model', 
        text: `I'm sorry, I encountered an issue processing your request: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again or contact support if the problem persists.` 
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Chat Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-2xl z-50 hover:scale-110 transition-transform active:scale-95 group"
      >
        <div className="absolute right-20 px-4 py-2 bg-slate-900 border border-white/10 rounded-xl text-xs font-bold text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl">
          Chat with Jo
        </div>
        {isOpen ? <X className="w-8 h-8" /> : <Smile className="w-8 h-8 group-hover:rotate-12 transition-transform" />}
        {!isOpen && (
          <div className="absolute -top-2 -right-2 w-6 h-6 bg-emerald-500 border-4 border-[#020617] rounded-full animate-pulse" />
        )}
      </button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed sm:bottom-28 sm:right-8 bottom-0 right-0 w-full sm:w-[420px] h-full sm:h-[650px] bg-slate-900 sm:rounded-[40px] rounded-none shadow-2xl z-50 flex flex-col overflow-hidden border border-white/10 backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="p-6 sm:p-8 bg-slate-800/50 border-b border-white/5 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
                  <Smile className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base sm:text-lg font-display tracking-tight">Jo</h3>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <p className="text-[10px] sm:text-xs text-slate-400 font-medium">Your AI Friend</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 sm:p-3 rounded-xl bg-white/5 text-slate-500 hover:bg-white/10 hover:text-white transition-all"
                  title="Close Chat"
                >
                  <X className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-grow overflow-y-auto p-6 sm:p-8 space-y-6 sm:space-y-8 bg-slate-900/50 scrollbar-hide">
              {messages.length === 0 && (
                <div className="text-center py-12">
                  <div className="w-24 h-24 rounded-[32px] bg-gradient-to-br from-blue-500/10 to-indigo-500/10 flex items-center justify-center mx-auto mb-6 border border-white/5">
                    <Smile className="w-12 h-12 text-blue-400" />
                  </div>
                  <p className="text-white font-bold text-2xl mb-2 tracking-tight">Hey, I'm Jo</p>
                  <p className="text-slate-400 text-sm font-medium mb-6 px-4">Your AI Friend & Career Companion. How can I help you navigate Bridgelyn today?</p>
                  
                  <div className="grid grid-cols-2 gap-2 max-w-[340px] mx-auto px-4">
                    <button onClick={() => setInput("How can I improve my portfolio?")} className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 hover:bg-white/10 transition-all text-left flex items-center gap-2">
                      <Cpu className="w-3 h-3 text-blue-400" /> Portfolio Tips
                    </button>
                    <button onClick={() => setInput("What are the eligibility criteria?")} className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 hover:bg-white/10 transition-all text-left flex items-center gap-2">
                      <ShieldCheck className="w-3 h-3 text-blue-400" /> Eligibility
                    </button>
                    <button onClick={() => setInput("Tell me about the Problem Bridgelyn solves.")} className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 hover:bg-white/10 transition-all text-left flex items-center gap-2">
                      <MessageSquare className="w-3 h-3 text-blue-400" /> The Problem
                    </button>
                    <button onClick={() => setInput("How does the Solution work?")} className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 hover:bg-white/10 transition-all text-left flex items-center gap-2">
                      <Activity className="w-3 h-3 text-blue-400" /> The Solution
                    </button>
                    <button onClick={() => setInput("Tell me about the 10 Human Quotients.")} className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 hover:bg-white/10 transition-all text-left flex items-center gap-2">
                      <Brain className="w-3 h-3 text-blue-400" /> Human Quotients
                    </button>
                    <button onClick={() => setInput("Who is Bridgelyn For?")} className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 hover:bg-white/10 transition-all text-left flex items-center gap-2">
                      <Users className="w-3 h-3 text-blue-400" /> Audience
                    </button>
                    <button onClick={() => setInput("Can you evaluate my project abstract? Here it is: ")} className="col-span-2 px-3 py-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-400 hover:bg-blue-500/20 transition-all text-left flex items-center gap-2">
                      <FileText className="w-3 h-3" /> Evaluate my Abstract
                    </button>
                  </div>

                  <div className="mt-8 px-6 py-4 rounded-2xl bg-blue-500/5 border border-blue-500/10 mx-8 space-y-2">
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Project Works & Guidance: <span className="text-blue-400 font-bold">vuegenixtech@gmail.com</span>
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Mentorship: <span className="text-indigo-400 font-bold">jeriljoyjoseph2000@gmail.com</span>
                    </p>
                  </div>
                </div>
              )}
              {messages.map((msg, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={i} 
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] p-5 rounded-3xl ${msg.role === 'user' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-slate-200 border border-white/10 backdrop-blur-sm'}`}>
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>
                  </div>
                </motion.div>
              ))}
              {streamingText && (
                <div className="flex justify-start">
                  <div className="max-w-[85%] p-5 rounded-3xl bg-white/5 text-slate-200 border border-white/10 backdrop-blur-sm">
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown>{streamingText}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              )}
              {isLoading && !streamingText && (
                <div className="flex justify-start">
                  <div className="bg-white/5 p-5 rounded-3xl border border-white/10 flex gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-6 sm:p-8 bg-slate-800/50 border-t border-white/5">
              <div className="relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask anything..."
                  className="w-full pl-6 sm:pl-8 pr-14 sm:pr-16 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-sm sm:text-base text-white placeholder:text-slate-600"
                />
                <button
                  onClick={handleSend}
                  disabled={isLoading || !input.trim()}
                  className="absolute right-2 top-2 sm:right-2.5 sm:top-2.5 w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                >
                  <Send className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
