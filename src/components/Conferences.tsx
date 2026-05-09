import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Globe, 
  MapPin, 
  Calendar, 
  ArrowRight, 
  ChevronRight, 
  ChevronLeft,
  Cpu,
  Zap,
  Wifi,
  WifiOff,
  CheckCircle2,
  Table as TableIcon,
  X,
  Loader2,
  Trophy,
  Star,
  Camera,
  AlertCircle,
  ExternalLink as ExternalLinkIcon,
  Sparkles
} from 'lucide-react';
import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Notification, NotificationType } from './Notification';
import { sendEmail } from '../services/emailService';
import * as aiService from '../services/aiService';

interface Conference {
  id: string;
  title: string;
  date: string;
  location: string;
  type: 'Online' | 'Offline';
  category: 'Technical' | 'Non-Technical';
  region: 'India' | 'International';
  banner: string;
  link: string;
}

const MOCK_CONFERENCES: Conference[] = [
  {
    id: '1',
    title: 'Google I/O 2024',
    date: 'May 14, 2024',
    location: 'Mountain View, CA',
    type: 'Offline',
    category: 'Technical',
    region: 'International',
    banner: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=2070',
    link: 'https://io.google/2024/'
  },
  {
    id: '2',
    title: 'Microsoft Build',
    date: 'May 21-23, 2024',
    location: 'Seattle, WA',
    type: 'Online',
    category: 'Technical',
    region: 'International',
    banner: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=2070',
    link: 'https://build.microsoft.com/'
  },
  {
    id: '3',
    title: 'Web Summit 2024',
    date: 'Nov 11-14, 2024',
    location: 'Lisbon, Portugal',
    type: 'Offline',
    category: 'Technical',
    region: 'International',
    banner: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&q=80&w=2070',
    link: 'https://websummit.com/'
  },
  {
    id: '4',
    title: 'AWS re:Invent 2024',
    date: 'Dec 2-6, 2024',
    location: 'Las Vegas, NV',
    type: 'Offline',
    category: 'Technical',
    region: 'International',
    banner: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=2070',
    link: 'https://reinvent.awsevents.com/'
  },
  {
    id: '5',
    title: 'WWDC 2024',
    date: 'June 10-14, 2024',
    location: 'Cupertino, CA',
    type: 'Online',
    category: 'Technical',
    region: 'International',
    banner: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=2070',
    link: 'https://developer.apple.com/wwdc24/'
  },
  {
    id: '6',
    title: 'Collision 2024',
    date: 'June 17-20, 2024',
    location: 'Toronto, Canada',
    type: 'Offline',
    category: 'Technical',
    region: 'International',
    banner: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&q=80&w=2070',
    link: 'https://collisionconf.com/'
  },
  {
    id: 'ind-1',
    title: 'NASSCOM Technology & Leadership Forum',
    date: 'Feb 20-22, 2025',
    location: 'Mumbai, India',
    type: 'Offline',
    category: 'Technical',
    region: 'India',
    banner: 'https://images.unsplash.com/photo-1475721027187-402474426028?auto=format&fit=crop&q=80&w=2070',
    link: 'https://nasscom.in/ntlf2025'
  },
  {
    id: 'ind-2',
    title: 'PyCon India 2024',
    date: 'Sept 20-23, 2024',
    location: 'Bangalore, India',
    type: 'Offline',
    category: 'Technical',
    region: 'India',
    banner: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80&w=2070',
    link: 'https://in.pycon.org/2024/'
  },
  {
    id: 'ind-3',
    title: 'ET Global Business Summit',
    date: 'March 15-16, 2025',
    location: 'New Delhi, India',
    type: 'Offline',
    category: 'Non-Technical',
    region: 'India',
    banner: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&q=80&w=2070',
    link: 'https://et-gbs.com/'
  }
];

export default function Conferences() {
  const [liveConferences, setLiveConferences] = useState<Conference[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'Online' | 'Offline'>('all');
  const [showQuickLook, setShowQuickLook] = useState(false);
  const [registering, setRegistering] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitData, setSubmitData] = useState({
    conferenceId: '',
    conferenceTitle: '',
    proofType: 'certificate' as 'certificate' | 'screenshot',
    proofUrl: '',
    feedback: '',
    rating: 5
  });
  const [submittingProof, setSubmittingProof] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);
  
  useEffect(() => {
    const fetchLiveEvents = async () => {
      try {
        const data = await aiService.fetchLiveEvents();
        if (data && data.length > 0) {
          // Adapt AI data to Conference interface if needed
          const adaptedData = data.map((item: any) => ({
            id: item.id || String(Math.random()),
            title: item.title || item.name,
            date: item.date || 'TBA',
            location: item.location || 'Hybrid',
            type: (item.type as any) || 'Online',
            category: (item.category as any) || 'Technical',
            region: (item.region as any) || (Math.random() > 0.5 ? 'India' : 'International'),
            banner: item.banner || `https://images.unsplash.com/photo-1540575861501-7ce0e220bed1?auto=format&fit=crop&q=80&w=2070`,
            link: item.link || '#'
          }));
          setLiveConferences(adaptedData);
        }
      } catch (err) {
        console.error("Failed to fetch live events:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLiveEvents();
  }, []);

  const conferencesToDisplay = liveConferences.length > 0 ? liveConferences : MOCK_CONFERENCES;
  const filtered = filter === 'all' ? conferencesToDisplay : conferencesToDisplay.filter(c => c.type === filter);

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSubmitData(prev => ({ ...prev, proofUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSubmittingProof(true);
    try {
      const { awardXP } = await import('../services/gamification');
      const { db } = await import('../firebase');
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');

      // 1. Save submission
      await addDoc(collection(db, 'conference_submissions'), {
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName,
        ...submitData,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      // 2. Award XP (Base XP for submission)
      await awardXP(auth.currentUser.uid, 50, `Conference Proof: ${submitData.conferenceTitle}`);

      setSubmitSuccess(true);
      setTimeout(() => {
        setSubmitSuccess(false);
        setShowSubmitModal(false);
        setSubmitData({
          conferenceId: '',
          conferenceTitle: '',
          proofType: 'certificate',
          proofUrl: '',
          feedback: '',
          rating: 5
        });
      }, 3000);
    } catch (err) {
      console.error("Submission failed:", err);
    } finally {
      setSubmittingProof(false);
    }
  };

  const handleRegister = async (conf: Conference) => {
    if (!auth.currentUser) {
      setNotification({ message: 'Request in queue', type: 'error' });
      return;
    }

    setRegistering(conf.id);
    try {
      const userEmail = auth.currentUser.email;
      const userName = auth.currentUser.displayName || userEmail?.split('@')[0];

      // Send confirmation email
      if (userEmail) {
        await sendEmail(
          userEmail,
          `CONFIRMATION: Your Spot is Reserved for ${conf.title}`,
          `
            <div style="font-family: sans-serif; padding: 20px; color: #020617;">
              <h1 style="color: #2563eb;">Registration Confirmed!</h1>
              <p>Hi ${userName},</p>
              <p>We're excited to confirm your registration for <strong>${conf.title}</strong>.</p>
              <div style="margin: 20px 0; padding: 20px; background-color: #f8fafc; border-radius: 12px; border-left: 4px solid #2563eb;">
                <p style="margin: 5px 0;"><strong>Date:</strong> ${conf.date}</p>
                <p style="margin: 5px 0;"><strong>Location:</strong> ${conf.location}</p>
                <p style="margin: 5px 0;"><strong>Type:</strong> ${conf.type}</p>
              </div>
              <p>Prepare your questions and get ready for an amazing experience!</p>
              <p style="margin-top: 30px; font-size: 12px; color: #64748b;">Best regards,<br>The BridgeLyn Team</p>
            </div>
          `
        );
      }

      setSuccessId(conf.id);
      setNotification({ message: 'Request submitted successfully', type: 'success' });
      setTimeout(() => setSuccessId(null), 3000);
    } catch (err) {
      setNotification({ message: 'Request in queue', type: 'error' });
      console.error("Email notification failed:", err);
    } finally {
      setRegistering(null);
    }
  };

  const renderSlider = (title: string, data: Conference[]) => {
    if (data.length === 0) return null;
    
    return (
      <motion.div 
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="space-y-8"
      >
        <div className="flex justify-between items-end px-4">
          <div className="space-y-1">
            <h3 className="text-3xl font-black text-white font-display tracking-tight flex items-center gap-4">
              {title} 
              <span className="text-[10px] bg-blue-600/20 border border-blue-500/30 px-3 py-1 rounded-full text-blue-400 uppercase tracking-widest font-black">
                {data.length} Events
              </span>
            </h3>
            <p className="text-slate-500 text-sm font-medium">Curated high-impact professional gatherings.</p>
          </div>
          <div className="flex gap-3">
            <button className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-all">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-all">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        <div className="flex gap-8 overflow-x-auto pb-12 px-4 scrollbar-hide no-scrollbar snap-x snap-mandatory">
          {data.map((conf, i) => (
            <motion.div 
              key={conf.id}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
              className="min-w-[320px] md:min-w-[440px] snap-start group relative"
            >
              <div className="relative bg-white/5 border border-white/10 rounded-[48px] overflow-hidden backdrop-blur-3xl shadow-2xl transition-all duration-500 group-hover:border-blue-500/50 group-hover:shadow-blue-500/20">
                <div className="h-64 relative overflow-hidden">
                  <img 
                    src={conf.banner} 
                    alt={conf.title} 
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 group-hover:rotate-1" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-80" />
                  
                  <div className="absolute top-6 left-6 flex gap-2">
                    <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border backdrop-blur-md shadow-lg ${
                      conf.type === 'Online' 
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                        : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                    }`}>
                      {conf.type === 'Online' ? <Wifi className="w-3 h-3 inline mr-2" /> : <WifiOff className="w-3 h-3 inline mr-2" />}
                      {conf.type}
                    </span>
                  </div>

                  <div className="absolute bottom-6 left-6 right-6">
                    <span className="inline-block px-3 py-1 rounded-lg bg-white/10 border border-white/10 text-[9px] font-black text-white uppercase tracking-widest mb-3 backdrop-blur-md">
                      {conf.category}
                    </span>
                    <h4 className="text-2xl md:text-3xl font-black text-white line-clamp-1 leading-tight">{conf.title}</h4>
                  </div>
                </div>

                <div className="p-8 space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 text-xs text-slate-400 font-bold">
                        <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                          <Calendar className="w-4 h-4" />
                        </div>
                        {conf.date}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400 font-bold">
                        <div className="w-8 h-8 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                          <MapPin className="w-4 h-4" />
                        </div>
                        {conf.location}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <button 
                      onClick={() => handleRegister(conf)}
                      disabled={!!registering || successId === conf.id}
                      className={`relative w-full h-14 rounded-2xl text-sm font-black uppercase tracking-widest flex items-center justify-center gap-3 overflow-hidden shadow-xl transition-all ${
                        successId === conf.id ? 'bg-emerald-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-500 hover:scale-[1.02] active:scale-95'
                      }`}
                    >
                      {registering === conf.id ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : successId === conf.id ? (
                        <><CheckCircle2 className="w-5 h-5" /> Registered</>
                      ) : (
                        <>Register Now</>
                      )}
                    </button>
                    
                    <a 
                      href={conf.link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="group/btn relative w-full h-14 rounded-2xl bg-white/5 border border-white/10 text-white text-sm font-black uppercase tracking-widest flex items-center justify-center gap-3 overflow-hidden hover:bg-white/10 transition-all"
                    >
                      <span className="relative z-10 flex items-center gap-2">
                         Official Portal <ExternalLinkIcon className="w-4 h-4" />
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    );
  };

  return (
    <section id="conferences" className="py-24 space-y-24 bg-slate-950 overflow-hidden">
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>
      {/* Submission Modal */}
      <AnimatePresence>
        {showSubmitModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 backdrop-blur-2xl bg-slate-950/80"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-2xl bg-slate-900 border border-white/10 rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="p-8 border-b border-white/10 flex justify-between items-center bg-white/5">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-emerald-600/10 text-emerald-400">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tight">Submit Proof</h3>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Claim your XP rewards</p>
                  </div>
                </div>
                <button onClick={() => setShowSubmitModal(false)} className="p-2 text-slate-400 hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmitProof} className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Conference Title</label>
                  <input 
                    type="text" 
                    required
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                    placeholder="Which event did you attend?"
                    value={submitData.conferenceTitle}
                    onChange={(e) => setSubmitData(p => ({ ...p, conferenceTitle: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Proof Type</label>
                    <select 
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-bold"
                      value={submitData.proofType}
                      onChange={(e) => setSubmitData(p => ({ ...p, proofType: e.target.value as any }))}
                    >
                      <option value="certificate">Certificate</option>
                      <option value="screenshot">Screenshot</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Rating</label>
                    <div className="flex items-center gap-2 h-[60px] px-4 font-bold text-white bg-white/5 border border-white/10 rounded-2xl">
                       <Star className="w-4 h-4 text-yellow-500 fill-current" />
                       <input 
                         type="number" min="1" max="5" 
                         className="bg-transparent border-none outline-none w-12"
                         value={submitData.rating}
                         onChange={(e) => setSubmitData(p => ({ ...p, rating: parseInt(e.target.value) }))}
                       />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Feedback & Key Learnings</label>
                  <textarea 
                    required
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-emerald-500 transition-all h-24 resize-none"
                    placeholder="Tell us what you learned..."
                    value={submitData.feedback}
                    onChange={(e) => setSubmitData(p => ({ ...p, feedback: e.target.value }))}
                  />
                </div>

                <div className="space-y-2 text-center">
                  <label className="block p-8 border-2 border-dashed border-white/10 rounded-3xl cursor-pointer hover:bg-white/5 transition-all group">
                    <Camera className="w-10 h-10 text-slate-600 mx-auto mb-3 group-hover:scale-110 transition-transform" />
                    <p className="text-xs font-bold text-slate-400">Upload {submitData.proofType} proof</p>
                    <p className="text-[9px] text-slate-600 mt-1 uppercase tracking-widest">+50 XP Reward</p>
                    <input type="file" className="hidden" accept="image/*" onChange={handleProofUpload} required />
                  </label>
                  {submitData.proofUrl && (
                    <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-2 flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-3 h-3" /> Proof Uploaded
                    </p>
                  )}
                </div>

                <button 
                  type="submit"
                  disabled={submittingProof || submitSuccess}
                  className={`w-full py-5 rounded-2xl text-sm font-black uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all ${
                    submitSuccess ? 'bg-emerald-500 text-white' : 'bg-white text-slate-950 hover:bg-emerald-400 active:scale-95 shadow-xl shadow-white/5'
                  }`}
                >
                  {submittingProof ? <Loader2 className="w-6 h-6 animate-spin" /> : submitSuccess ? <><CheckCircle2 className="w-6 h-6" /> Submission Successful!</> : 'Finalize Submission'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Look Modal */}
      <AnimatePresence>
        {showQuickLook && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowQuickLook(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 backdrop-blur-xl bg-slate-950/90 cursor-pointer"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl bg-slate-900 border border-white/10 rounded-[40px] shadow-2xl overflow-hidden cursor-default flex flex-col max-h-[90vh]"
            >
              <div className="p-6 md:p-10 border-b border-white/10 flex justify-between items-center bg-white/5 shrink-0">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-blue-600/10 text-blue-400">
                    <TableIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tight">Event Schedule</h3>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Real-time Global Networking Calendar</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowQuickLook(false)}
                  className="p-4 rounded-2xl hover:bg-white/10 text-slate-400 hover:text-white transition-all bg-white/5 border border-white/5"
                >
                  <X className="w-7 h-7" />
                </button>
              </div>
              <div className="overflow-y-auto flex-1 no-scrollbar pt-2">
                <table className="w-full text-left">
                  <thead className="sticky top-9 z-10 bg-slate-900/95 backdrop-blur-md shadow-sm">
                    <tr className="text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-white/5">
                      <th className="px-8 py-6">Conference</th>
                      <th className="px-8 py-6">Date</th>
                      <th className="px-8 py-6">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {MOCK_CONFERENCES.map((c) => (
                      <tr key={c.id} className="hover:bg-white/5 transition-colors group">
                        <td className="px-8 py-6">
                          <div className="text-base font-bold text-white group-hover:text-blue-400 transition-colors uppercase tracking-tight">{c.title}</div>
                          <div className="text-xs text-slate-500 font-medium">{c.location}</div>
                        </td>
                        <td className="px-8 py-6 text-sm font-bold text-slate-300">{c.date}</td>
                        <td className="px-8 py-6">
                          <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                            c.type === 'Online' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                          }`}>
                            {c.type}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-8 bg-slate-950/50 border-t border-white/5 text-center shrink-0">
                <button 
                  onClick={() => setShowQuickLook(false)}
                  className="px-12 py-3 rounded-2xl bg-white text-slate-950 text-[10px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl"
                >
                  Close Schedule
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Background Elements */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-600/10 rounded-full blur-[150px] -z-10 animate-pulse" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[120px] -z-10" />

      <div className="max-w-7xl mx-auto px-4 space-y-8">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-blue-600/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-[0.3em] mb-4">
            <Globe className="w-4 h-4 animate-spin-slow" /> Global Events Network
          </div>
          <h2 className="text-6xl md:text-8xl font-black text-white tracking-tighter font-display leading-[0.9]">
            The World <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 underline decoration-blue-600/30">Connects Here</span>
          </h2>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto font-medium leading-relaxed">
            Direct access to the most influential technical summits, innovation hubs, and career accelerators across the globe.
          </p>
          
          <div className="flex flex-wrap justify-center gap-4 pt-8">
            <button
               onClick={() => setShowSubmitModal(true)}
               className="px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest bg-emerald-600 text-white shadow-xl shadow-emerald-600/20 hover:bg-emerald-500 transition-all flex items-center gap-2"
            >
              <Trophy className="w-4 h-4" /> Submit Proof & Get XP
            </button>
            <button
              onClick={() => setShowQuickLook(true)}
              className="px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest bg-white/5 text-blue-400 border border-blue-500/20 hover:bg-blue-500/10 transition-all flex items-center gap-2"
            >
              <TableIcon className="w-4 h-4" /> Event Quick Look
            </button>
            {(['all', 'Online', 'Offline'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={`px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${
                  filter === t 
                    ? 'bg-blue-600 text-white shadow-2xl shadow-blue-600/30 scale-110' 
                    : 'bg-white/5 text-slate-400 border border-white/10 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="max-w-[1600px] mx-auto space-y-32">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
             <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
             <p className="text-slate-500 font-black uppercase text-xs tracking-[0.3em] animate-pulse">Syncing with Global Protocol...</p>
          </div>
        ) : (
          <>
            {renderSlider("Indian Circuit", filtered.filter(c => c.region === 'India'))}
            {renderSlider("International Summits", filtered.filter(c => c.region === 'International'))}
          </>
        )}
      </div>

      {/* Trust Quote / Banner */}
      <div className="max-w-5xl mx-auto px-4">
        <div className="relative p-12 rounded-[60px] bg-white/5 border border-white/10 backdrop-blur-xl text-center space-y-6 overflow-hidden transition-all hover:border-blue-500/30">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent" />
          <Zap className="w-12 h-12 text-yellow-400 mx-auto animate-pulse" />
          <h3 className="text-3xl font-black text-white font-display">Expand Your Horizon</h3>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto italic">
            "Professional growth happens outside your comfort zone. These events are the catalysts for your next career breakthrough."
          </p>
          <div className="pt-4 text-xs font-black text-blue-400 uppercase tracking-[0.2em]">Bridgelyn Network Consensus</div>
        </div>
      </div>
    </section>
  );
}

function ExternalLink({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" x2="21" y1="14" y2="3" />
    </svg>
  );
}
