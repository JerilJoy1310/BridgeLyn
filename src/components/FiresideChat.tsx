import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Flame, 
  MessageSquare, 
  Users, 
  Calendar, 
  Play, 
  ChevronRight, 
  Mic2, 
  Video,
  Share2,
  Heart,
  Send,
  Loader2,
  Download,
  Scissors,
  AlertCircle
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, signInWithGoogle } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { generateVideo } from '../lib/gemini';
import { Notification, NotificationType } from './Notification';

interface ChatSession {
  id: string;
  title: string;
  guest: string;
  role: string;
  date: string;
  time: string;
  description: string;
  image: string;
  status: 'live' | 'upcoming' | 'recorded';
  attendees: number;
  segments?: string[];
}

const SESSIONS: ChatSession[] = [
  {
    id: '1',
    title: "The Future of AI in Fintech",
    guest: "Sarah Chen",
    role: "VP of Engineering, Stripe",
    date: "April 15, 2026",
    time: "6:00 PM IST",
    description: "An informal conversation about how AI is reshaping global payments and what it means for the next generation of engineers.",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=1000",
    status: 'upcoming',
    attendees: 1240
  },
  {
    id: '2',
    title: "Building Trust in Curated Networks",
    guest: "Jeril Joy Joseph",
    role: "Founder, Bridgelyn",
    date: "April 10, 2026",
    time: "7:00 PM IST",
    description: "Discussing the philosophy behind Bridgelyn and why trust is the most important currency in professional networking.",
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=1000",
    status: 'upcoming',
    attendees: 850
  },
  {
    id: '3',
    title: "Scaling Engineering Teams",
    guest: "David Miller",
    role: "CTO, Razorpay",
    date: "March 28, 2026",
    time: "Recorded",
    description: "Insights into hiring, culture, and technical excellence in high-growth startups.",
    image: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=1000",
    status: 'recorded',
    attendees: 3200,
    segments: [
      "Hiring for Culture",
      "Technical Debt Management",
      "Scaling from 10 to 100",
      "The Future of Remote Work"
    ]
  }
];

export default function FiresideChat() {
  const [selectedSession, setSelectedSession] = useState<ChatSession | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'upcoming' | 'recorded'>('all');
  const [isRegistering, setIsRegistering] = useState(false);
  const [isGeneratingClip, setIsGeneratingClip] = useState(false);
  const [generatedClipUrl, setGeneratedClipUrl] = useState<string | null>(null);
  const [selectedSegment, setSelectedSegment] = useState<string>('Entire Chat');
  const [isLiked, setIsLiked] = useState<Record<string, boolean>>({});
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  const filteredSessions = SESSIONS.filter(s => 
    activeTab === 'all' ? true : s.status === activeTab
  );

  const handleRegister = async (session: ChatSession) => {
    if (!auth.currentUser) {
      await signInWithGoogle();
      return;
    }

    setIsRegistering(true);
    try {
      await addDoc(collection(db, 'fireside_registrations'), {
        uid: auth.currentUser.uid,
        sessionId: session.id,
        sessionTitle: session.title,
        registeredAt: serverTimestamp()
      });
      setNotification({ message: 'Request submitted successfully', type: 'success' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'fireside_registrations');
    } finally {
      setIsRegistering(false);
    }
  };

  const handleGenerateClip = async () => {
    if (!selectedSession) return;
    
    setIsGeneratingClip(true);
    setGeneratedClipUrl(null);
    
    try {
      const prompt = `A cinematic short video clip representing a fireside chat segment about "${selectedSegment}" in the context of "${selectedSession.title}". The scene should feature professional speakers in a relaxed, warm studio setting with soft lighting.`;
      const videoUrl = await generateVideo(prompt, "16:9");
      setGeneratedClipUrl(videoUrl);
    } catch (error) {
      console.error("Failed to generate clip:", error);
      setNotification({ message: 'Request in queue', type: 'error' });
    } finally {
      setIsGeneratingClip(false);
    }
  };

  const handleShare = (session: ChatSession) => {
    const text = `Check out this Fireside Chat on Bridgelyn: ${session.title} with ${session.guest}`;
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: 'Bridgelyn Fireside Chat', text, url });
    } else {
      navigator.clipboard.writeText(`${text} ${url}`);
      setNotification({ message: 'Request submitted successfully', type: 'success' });
    }
  };

  const toggleLike = (id: string) => {
    setIsLiked(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id="fireside-chat" className="py-24 bg-[#020617] relative overflow-hidden">
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-orange-500/5 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div className="max-w-2xl">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-bold mb-6"
            >
              <Flame className="w-4 h-4" />
              Fireside Chat
            </motion.div>
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-4xl md:text-6xl font-bold text-white mb-6 tracking-tight font-display"
            >
              Authentic <span className="text-orange-500">Conversations</span>
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-xl text-slate-400 leading-relaxed"
            >
              Informal, moderated dialogues with industry leaders. No scripts, no formal presentations—just real stories and raw insights.
            </motion.p>
          </div>

          <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
            {(['all', 'upcoming', 'recorded'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2.5 rounded-xl text-sm font-bold capitalize transition-all ${activeTab === tab ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20' : 'text-slate-400 hover:text-white'}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredSessions.map((session, index) => (
            <motion.div
              key={session.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="group relative bg-slate-900/50 rounded-[32px] border border-white/5 overflow-hidden hover:border-orange-500/30 transition-all duration-500"
            >
              {/* Image Container */}
              <div className="relative h-64 overflow-hidden">
                <img 
                  src={session.image} 
                  alt={session.guest}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
                
                {/* Status Badge */}
                <div className="absolute top-6 left-6">
                  <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest backdrop-blur-md border ${
                    session.status === 'live' ? 'bg-red-500/20 border-red-500/30 text-red-400' :
                    session.status === 'upcoming' ? 'bg-orange-500/20 border-orange-500/30 text-orange-400' :
                    'bg-blue-500/20 border-blue-500/30 text-blue-400'
                  }`}>
                    {session.status}
                  </div>
                </div>

                {/* Play Button for Recorded */}
                {session.status === 'recorded' && (
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
                      <Play className="w-8 h-8 text-white fill-current" />
                    </div>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-8">
                <div className="flex items-center gap-3 mb-4 text-slate-500 text-xs font-bold uppercase tracking-widest">
                  <Calendar className="w-4 h-4" />
                  {session.date} • {session.time}
                </div>
                
                <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-orange-500 transition-colors">
                  {session.title}
                </h3>
                
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center">
                    <Mic2 className="w-4 h-4 text-orange-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white leading-none">{session.guest}</p>
                    <p className="text-xs text-slate-500 mt-1">{session.role}</p>
                  </div>
                </div>

                <p className="text-sm text-slate-400 leading-relaxed mb-8 line-clamp-2">
                  {session.description}
                </p>

                <div className="flex items-center justify-between pt-6 border-t border-white/5">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                      <Users className="w-4 h-4" />
                      {session.attendees.toLocaleString()}
                    </div>
                    <button 
                      onClick={() => toggleLike(session.id)}
                      className={`transition-colors ${isLiked[session.id] ? 'text-red-500' : 'text-slate-500 hover:text-red-400'}`}
                    >
                      <Heart className={`w-4 h-4 ${isLiked[session.id] ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                  <button 
                    onClick={() => setSelectedSession(session)}
                    className="flex items-center gap-2 text-sm font-bold text-white hover:text-orange-500 transition-colors group/btn"
                  >
                    {session.status === 'recorded' ? 'Watch Now' : 'Register'}
                    <ChevronRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Session Modal */}
      <AnimatePresence>
        {selectedSession && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedSession(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-4xl bg-slate-900 rounded-[40px] border border-white/10 overflow-hidden shadow-2xl"
            >
              <div className="grid lg:grid-cols-2">
                <div className="relative h-64 lg:h-full">
                  <img 
                    src={selectedSession.image} 
                    alt={selectedSession.guest}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 lg:bg-gradient-to-r lg:from-transparent lg:to-slate-900" />
                </div>

                <div className="p-8 lg:p-12">
                  <button 
                    onClick={() => setSelectedSession(null)}
                    className="absolute top-6 right-6 p-2 rounded-full bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition-all"
                  >
                    <ChevronRight className="w-6 h-6 rotate-180" />
                  </button>

                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-[10px] font-bold uppercase tracking-widest mb-6">
                    {selectedSession.status} Session
                  </div>

                  <h3 className="text-3xl lg:text-4xl font-bold text-white mb-4 font-display">
                    {selectedSession.title}
                  </h3>

                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center">
                      <Mic2 className="w-6 h-6 text-orange-400" />
                    </div>
                    <div>
                      <p className="text-lg font-bold text-white">{selectedSession.guest}</p>
                      <p className="text-sm text-slate-500">{selectedSession.role}</p>
                    </div>
                  </div>

                  <p className="text-slate-400 leading-relaxed mb-8">
                    {selectedSession.description}
                  </p>

                  <div className="space-y-4 mb-8">
                    <div className="flex items-center gap-3 text-slate-300">
                      <Calendar className="w-5 h-5 text-orange-500" />
                      <span className="font-medium">{selectedSession.date}</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-300">
                      <Users className="w-5 h-5 text-orange-500" />
                      <span className="font-medium">{selectedSession.attendees.toLocaleString()} people registered</span>
                    </div>
                  </div>

                  {/* Video Clip Generation Section */}
                  {selectedSession.status === 'recorded' && (
                    <div className="mb-8 p-6 rounded-3xl bg-white/5 border border-white/10">
                      <div className="flex items-center gap-2 mb-4 text-orange-400">
                        <Scissors className="w-5 h-5" />
                        <h4 className="font-bold text-sm uppercase tracking-widest">Generate AI Clip (Veo)</h4>
                      </div>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Select Segment</label>
                          <select 
                            value={selectedSegment}
                            onChange={(e) => setSelectedSegment(e.target.value)}
                            className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-2 text-sm text-white outline-none focus:border-orange-500 transition-all"
                          >
                            <option value="Entire Chat">Entire Chat Highlights</option>
                            {selectedSession.segments?.map(seg => (
                              <option key={seg} value={seg}>{seg}</option>
                            ))}
                          </select>
                        </div>

                        {generatedClipUrl ? (
                          <div className="space-y-4">
                            <video 
                              src={generatedClipUrl} 
                              controls 
                              className="w-full rounded-2xl border border-white/10 shadow-2xl"
                            />
                            <a 
                              href={generatedClipUrl} 
                              download="fireside-clip.mp4"
                              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-500 transition-all"
                            >
                              <Download className="w-4 h-4" />
                              Download Clip
                            </a>
                          </div>
                        ) : (
                          <button
                            onClick={handleGenerateClip}
                            disabled={isGeneratingClip}
                            className="w-full py-3 rounded-xl bg-white/10 text-white font-bold text-sm hover:bg-white/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                          >
                            {isGeneratingClip ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Generating Clip...
                              </>
                            ) : (
                              <>
                                <Video className="w-4 h-4" />
                                Generate Short Clip
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-4">
                    <button 
                      onClick={() => selectedSession.status === 'recorded' ? setNotification({ message: 'Request submitted successfully', type: 'success' }) : handleRegister(selectedSession)}
                      disabled={isRegistering}
                      className="flex-grow py-4 rounded-2xl bg-orange-500 text-white font-bold hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isRegistering ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        selectedSession.status === 'recorded' ? <Play className="w-5 h-5 fill-current" /> : <Send className="w-5 h-5" />
                      )}
                      {selectedSession.status === 'recorded' ? 'Watch Full Session' : 'Register for Free'}
                    </button>
                    <button 
                      onClick={() => handleShare(selectedSession)}
                      className="px-6 py-4 rounded-2xl bg-white/5 text-white font-bold hover:bg-white/10 transition-all border border-white/10 flex items-center justify-center gap-2"
                    >
                      <Share2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
