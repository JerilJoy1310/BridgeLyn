import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Shield, MessageCircle, Users, ArrowRight, Sparkles, Brain, Zap, CheckCircle2, Send, Loader2 } from 'lucide-react';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';

const WELLBEING_RESOURCES = [
  {
    title: "Building Resilience",
    desc: "Learn techniques to bounce back from setbacks and stay focused on your goals.",
    icon: Shield,
    color: "text-blue-400",
    bg: "bg-blue-400/10"
  },
  {
    title: "Emotional Intelligence",
    desc: "Understand and manage your emotions to navigate complex social and professional situations.",
    icon: Brain,
    color: "text-purple-400",
    bg: "bg-purple-400/10"
  },
  {
    title: "Stress Management",
    desc: "Practical strategies for maintaining mental clarity during high-pressure exam or interview seasons.",
    icon: Zap,
    color: "text-yellow-400",
    bg: "bg-yellow-400/10"
  }
];

interface EmotionalSupportProps {
  user: any;
  isProfileComplete: boolean;
  onShowAuth: () => void;
  onShowProfile: () => void;
}

const EmotionalSupport: React.FC<EmotionalSupportProps> = ({ user, isProfileComplete, onShowAuth, onShowProfile }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);

  const handleOpenModal = () => {
    if (!user) {
      onShowAuth();
      return;
    }
    if (!isProfileComplete) {
      onShowProfile();
      return;
    }
    setIsModalOpen(true);
  };

  useEffect(() => {
    const fetchProfile = async () => {
      if (auth.currentUser) {
        try {
          const docRef = doc(db, 'profiles', auth.currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setUserProfile(docSnap.data());
          }
        } catch (err) {
          console.error("Error fetching profile:", err);
        }
      }
    };
    if (isModalOpen) {
      fetchProfile();
    }
  }, [isModalOpen]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setIsSending(true);
    const userName = userProfile?.name || auth.currentUser?.displayName || 'Anonymous';
    const userEmail = userProfile?.personalEmail || auth.currentUser?.email || 'N/A';
    const userPhone = userProfile?.phoneNumber || 'Not Provided';

    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: ["vuegenixtech@gmail.com"],
          subject: `Emotional Support Request - ${userName}`,
          body: `
            Emotional Support Request
            Student: ${userName}
            Email: ${userEmail}
            Phone: ${userPhone}
            
            Message:
            ${message}
          `,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #333;">
              <h2 style="color: #ec4899;">Emotional Support Request</h2>
              <p><strong>Student:</strong> ${userName}</p>
              <p><strong>Email:</strong> ${userEmail}</p>
              <p><strong>Phone:</strong> ${userPhone}</p>
              <hr style="border: 1px solid #eee;" />
              <div style="background: #fdf2f8; padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid #fbcfe8;">
                <p style="font-size: 16px; line-height: 1.6;">${message}</p>
              </div>
              <p style="font-size: 12px; color: #94a3b8;">This request was sent from the Bridgelyn Well-being portal.</p>
            </div>
          `
        })
      });

      if (response.ok) {
        setIsSuccess(true);
        setTimeout(() => {
          setIsModalOpen(false);
          setIsSuccess(false);
          setMessage('');
        }, 2000);
      }
    } catch (error) {
      console.error("Error sending support request:", error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section id="well-being" className="py-24 bg-slate-950 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-pink-500/5 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/10 text-pink-400 text-sm font-medium mb-6">
              <Heart className="w-4 h-4" />
              Bridgelyn Well-being
            </div>
            <h2 className="text-4xl md:text-6xl font-bold text-white mb-6 tracking-tight leading-tight">
              Beyond Career. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-400">
                Building Inner Strength.
              </span>
            </h2>
            <p className="text-slate-400 text-lg mb-8 leading-relaxed">
              We know that the journey to success isn't just about technical skills. It's about emotional resilience, mental clarity, and having someone to talk to when things get tough.
            </p>

            <div className="space-y-6 mb-10">
              {WELLBEING_RESOURCES.map((resource, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex gap-4"
                >
                  <div className={`w-12 h-12 shrink-0 rounded-xl ${resource.bg} flex items-center justify-center`}>
                    <resource.icon className={`w-6 h-6 ${resource.color}`} />
                  </div>
                  <div>
                    <h4 className="text-white font-bold mb-1">{resource.title}</h4>
                    <p className="text-slate-500 text-sm">{resource.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <button 
              onClick={handleOpenModal}
              className="px-8 py-4 rounded-2xl bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold hover:scale-105 transition-all shadow-xl shadow-pink-600/20 flex items-center gap-3"
            >
              <MessageCircle className="w-5 h-5" />
              Talk to an Emotional Mentor
              <ArrowRight className="w-5 h-5" />
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="aspect-square rounded-[48px] bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-8 relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-pink-500/10 via-transparent to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
              
              <div className="relative z-10 h-full flex flex-col justify-center text-center">
                <div className="w-24 h-24 rounded-full bg-pink-500/20 flex items-center justify-center mx-auto mb-8 animate-pulse">
                  <Sparkles className="w-12 h-12 text-pink-400" />
                </div>
                <h3 className="text-3xl font-bold text-white mb-4">A Safe Space for You</h3>
                <p className="text-slate-400 mb-8">
                  "Success is not final, failure is not fatal: it is the courage to continue that counts."
                </p>
                <div className="flex justify-center gap-4">
                  <div className="flex -space-x-3">
                    {[1, 2, 3, 4].map((i) => (
                      <img
                        key={i}
                        src={`https://picsum.photos/seed/mentor${i}/100/100`}
                        alt="Mentor"
                        className="w-10 h-10 rounded-full border-2 border-slate-900"
                        referrerPolicy="no-referrer"
                      />
                    ))}
                  </div>
                  <div className="text-sm text-slate-500 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    12+ Emotional Mentors Online
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Elements */}
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="absolute -top-6 -right-6 p-4 glass-dark rounded-2xl border border-pink-500/30 text-pink-400"
            >
              <Heart className="w-6 h-6" />
            </motion.div>
            <motion.div
              animate={{ y: [0, 10, 0] }}
              transition={{ duration: 5, repeat: Infinity }}
              className="absolute -bottom-6 -left-6 p-4 glass-dark rounded-2xl border border-purple-500/30 text-purple-400"
            >
              <Brain className="w-6 h-6" />
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Support Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-[32px] overflow-hidden shadow-2xl"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-pink-500/20 flex items-center justify-center">
                      <Heart className="w-5 h-5 text-pink-400" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">Connect with a Mentor</h3>
                      <p className="text-slate-500 text-xs">Your privacy is our priority.</p>
                    </div>
                  </div>
                  <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full hover:bg-white/5 text-slate-400">
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>

                {isSuccess ? (
                  <div className="text-center py-12">
                    <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
                      <CheckCircle2 className="w-10 h-10 text-green-400" />
                    </div>
                    <h4 className="text-2xl font-bold text-white mb-2">Message Sent</h4>
                    <p className="text-slate-400">A mentor will reach out to you shortly.</p>
                  </div>
                ) : (
                  <form onSubmit={handleSendMessage} className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-2">
                        How are you feeling today?
                      </label>
                      <textarea
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Share what's on your mind... (e.g., feeling overwhelmed, need motivation, or just want to talk)"
                        className="w-full h-40 bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white placeholder:text-slate-600 focus:border-pink-500/50 focus:ring-1 focus:ring-pink-500/50 transition-all resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSending}
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isSending ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Send className="w-5 h-5" />
                      )}
                      {isSending ? 'Sending...' : 'Send Message'}
                    </button>
                    
                    <p className="text-[10px] text-slate-500 text-center">
                      By sending this message, you agree to Bridgelyn's privacy policy. Your data is encrypted and shared only with certified mentors.
                    </p>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

const XCircle = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="10" />
    <line x1="15" y1="9" x2="9" y2="15" />
    <line x1="9" y1="9" x2="15" y2="15" />
  </svg>
);

export default EmotionalSupport;
