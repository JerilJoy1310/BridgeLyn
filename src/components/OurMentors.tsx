import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Search, 
  ChevronDown, 
  Mail, 
  Linkedin, 
  Globe, 
  Star, 
  ArrowRight,
  Briefcase,
  Building2,
  Award,
  ShieldCheck,
  UserCheck,
  ExternalLink,
  MessageSquare,
  Loader2
} from 'lucide-react';
import { collection, query, where, getDocs, onSnapshot, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Notification, NotificationType } from './Notification';

interface Mentor {
  id: string;
  name: string;
  title: string;
  description: string;
  image: string;
  linkedin?: string;
  company?: string;
  skills?: string[];
}

export default function OurMentors({ onShowAuth }: { onShowAuth: () => void }) {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isTableExpanded, setIsTableExpanded] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  const handleRequestInteraction = async (mentor: Mentor) => {
    if (!auth.currentUser) {
      onShowAuth();
      return;
    }

    setConnectingId(mentor.id);
    try {
      // 1. Create System Notification for Super Admin
      await addDoc(collection(db, 'system_notifications'), {
        title: 'New Mentor Connection Request',
        message: `${auth.currentUser.displayName || auth.currentUser.email} is requesting to connect with ${mentor.name}.`,
        type: 'mentor_request',
        studentId: auth.currentUser.uid,
        mentorId: mentor.id,
        createdAt: serverTimestamp(),
        read: false
      });

      // 2. Create connection_request doc
      await addDoc(collection(db, 'connection_requests'), {
        studentId: auth.currentUser.uid,
        studentEmail: auth.currentUser.email,
        studentName: auth.currentUser.displayName,
        mentorId: mentor.id,
        mentorName: mentor.name,
        status: 'pending',
        requestedAt: serverTimestamp()
      });

      // 3. Send Email Notification to superadmin
      const { sendEmail } = await import('../services/emailService');
      await sendEmail(
        'vuegenixtech@gmail.com',
        `MENTOR INTERACTION REQUEST: ${auth.currentUser.displayName || auth.currentUser.email} wants to connect with ${mentor.name}`,
        `
          <div style="font-family: 'Inter', sans-serif; padding: 40px; background-color: #020617; color: #f8fafc; border-radius: 32px; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #3b82f6;">Mentor Interaction Request</h2>
            <p><strong>Student:</strong> ${auth.currentUser.displayName} (${auth.currentUser.email})</p>
            <p><strong>Target Mentor:</strong> ${mentor.name} (${mentor.company || 'N/A'})</p>
            <p style="margin-top: 20px; color: #94a3b8; font-size: 13px;">Please review and authorize this connection in the Super Admin Portal.</p>
          </div>
        `
      );

      setNotification({ message: 'Request sent to Super Admin for approval.', type: 'success' });
    } catch (err) {
      console.error("Connection request failed:", err);
      setNotification({ message: 'Failed to send request. Please try again.', type: 'error' });
    } finally {
      setConnectingId(null);
    }
  };

  useEffect(() => {
    const q = query(collection(db, 'mentors'), orderBy('rank', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      const mentorData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mentor));
      setMentors(mentorData);
      setLoading(false);
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("OurMentors snapshot failed due to quota.");
        setLoading(false);
        return;
      }
      console.warn("Ordered fetch failed, falling back to client-side sort:", err);
      // Fallback in case of missing index or data inconsistencies 
      onSnapshot(collection(db, 'mentors'), (snap) => {
        const mentorData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mentor));
        setMentors(mentorData.sort((a: any, b: any) => {
          const ra = a.rank === 0 || a.rank === undefined ? 999999 : a.rank;
          const rb = b.rank === 0 || b.rank === undefined ? 999999 : b.rank;
          return ra - rb;
        }));
        setLoading(false);
      }, (err2) => {
        if (err2.message.toLowerCase().includes('quota exceeded') || err2.message.toLowerCase().includes('resource-exhausted')) {
          setLoading(false);
        } else {
          handleFirestoreError(err2, OperationType.GET, 'mentors');
        }
      });
    });
    return () => unsub();
  }, []);

  const featuredMentors = mentors.length > 0 ? mentors.slice(0, 3) : [
    {
      id: '1',
      name: 'Arjun Mehta',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
      company: 'Google',
      title: 'Senior Software Engineer',
      description: 'Expert in distributed systems and cloud architecture. Passionate about mentoring the next generation of Indian tech talent.',
      skills: ['Distributed Systems', 'Go', 'Kubernetes']
    },
    {
      id: '2',
      name: 'Priya Sharma',
      image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400',
      company: 'Meta',
      title: 'Product Designer',
      description: 'Crafting intuitive user experiences for millions. Specializing in mobile-first design and accessibility.',
      skills: ['UI/UX', 'Figma', 'Product Strategy']
    },
    {
      id: '3',
      name: 'Vikram Singh',
      image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=400',
      company: 'Microsoft',
      title: 'AI Research Lead',
      description: 'Pioneering advancements in Large Language Models. Bridging the gap between academic research and product innovation.',
      skills: ['Machine Learning', 'NLP', 'Python']
    }
  ];

  const filteredMentors = mentors.filter(m => 
    m.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <section id="our-mentors" className="relative py-24 px-6 overflow-hidden bg-[#020617]">
      {/* Background Decorations */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-600/5 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[100px] -z-10" />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <AnimatePresence>
          {notification && (
            <Notification 
              message={notification.message}
              type={notification.type}
              onClose={() => setNotification(null)}
            />
          )}
        </AnimatePresence>
        <div className="text-center mb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-[0.2em] mb-6"
          >
            <UserCheck className="w-3.5 h-3.5" /> Core Faculty & Industry Leaders
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-8xl font-black text-white tracking-tighter mb-8 font-display"
          >
            Meet Our <span className="text-gradient-blue italic">Mentors</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto font-medium leading-relaxed"
          >
            Exclusively hand-picked industry veterans dedicated to guiding the next generation of Indian technical leaders.
          </motion.p>
        </div>

        {/* Featured Mentors Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-32">
          {featuredMentors.map((mentor, index) => (
            <motion.div
              key={mentor.id}
              initial={{ opacity: 0, scale: 0.9, y: 50 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: index * 0.1, duration: 0.6 }}
              viewport={{ once: true }}
              className="group relative bg-white/5 border border-white/10 rounded-[40px] p-8 hover:bg-white/[0.08] transition-all duration-500 hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-2 overflow-hidden"
            >
              {/* Card Glow */}
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/20 rounded-full blur-[60px] group-hover:bg-blue-400/30 transition-all duration-700" />
              
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-8">
                  <div className="relative">
                    <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-white/10 group-hover:border-blue-500/50 transition-all duration-500 shadow-2xl">
                      <img 
                        src={mentor.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(mentor.name)}&background=random`} 
                        alt={mentor.name} 
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center border-4 border-[#020617] group-hover:scale-110 transition-all">
                      <ShieldCheck className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {mentor.linkedin && (
                      <a href={mentor.linkedin} target="_blank" rel="noopener noreferrer" className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-blue-400 hover:bg-white/10 transition-all">
                        <Linkedin className="w-4 h-4" />
                      </a>
                    )}
                    <button className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-all">
                      <Globe className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-2xl font-black text-white tracking-tight leading-none mb-2">{mentor.name}</h3>
                    <div className="flex items-center gap-2">
                      <div className="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                        {mentor.title}
                      </div>
                      <span className="text-slate-600 text-xs font-black uppercase tracking-widest">@</span>
                      <span className="text-blue-400 text-xs font-black uppercase tracking-widest">{mentor.company}</span>
                    </div>
                  </div>

                  <p className="text-slate-400 text-sm leading-relaxed font-medium line-clamp-3">
                    {mentor.description}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {mentor.skills?.slice(0, 3).map(skill => (
                      <span key={skill} className="px-3 py-1 rounded-xl bg-white/5 border border-white/5 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                        {skill}
                      </span>
                    ))}
                  </div>

                  <button 
                    onClick={() => handleRequestInteraction(mentor)}
                    disabled={connectingId === mentor.id}
                    className="w-full mt-6 py-4 rounded-2xl bg-white text-slate-900 font-bold text-sm tracking-wide hover:bg-slate-100 transition-all flex items-center justify-center gap-2 group/btn disabled:opacity-50"
                  >
                    {connectingId === mentor.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        Connect with Mentor
                        <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Directory Section - Collapsible Table */}
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row items-end justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-4xl font-black text-white tracking-tighter mb-4">Mentor Directory</h2>
              <p className="text-slate-500 font-medium leading-relaxed">
                Browse our complete list of verified industry experts across various domains.
              </p>
            </div>
            
            <div className="relative w-full md:w-96 group">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-hover:text-blue-400 transition-colors" />
              <input 
                type="text" 
                placeholder="Search by company, role or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-3xl py-4 pl-14 pr-6 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all backdrop-blur-xl"
              />
            </div>
          </div>

          <div className="relative overflow-hidden group">
            {/* Expand Overlay for when table is collapsed */}
            {!isTableExpanded && filteredMentors.length > 5 && (
              <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#020617] to-transparent z-10 pointer-events-none" />
            )}

            <div className={`overflow-x-auto rounded-[32px] border border-white/10 bg-white/5 backdrop-blur-xl transition-all duration-700 ${isTableExpanded ? 'max-h-[2000px]' : 'max-h-[480px]'}`}>
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5">
                    <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] min-w-[250px]">Mentor Identity</th>
                    <th className="px-8 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Context</th>
                    <th className="px-8 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Competencies</th>
                    <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(isTableExpanded ? filteredMentors : filteredMentors.slice(0, 5)).map((mentor) => (
                    <tr key={mentor.id} className="group hover:bg-white/5 transition-all">
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-6">
                          <div className="w-14 h-14 rounded-2xl overflow-hidden border border-white/10 group-hover:border-blue-500/50 transition-all">
                            <img 
                              src={mentor.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(mentor.name)}&background=random`} 
                              alt={mentor.name} 
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-bold text-white text-xl tracking-tight mb-1">{mentor.name}</p>
                            <div className="flex items-center gap-2">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Verified Expert</p>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-8">
                        <div className="space-y-1.5">
                          <div className="text-white font-bold text-sm tracking-tight">{mentor.title || 'Industry Professional'}</div>
                          <div className="flex items-center gap-2 text-blue-400 font-bold text-[10px] tracking-widest uppercase">
                            <Building2 className="w-3 h-3" />
                            {mentor.company || 'Confidential'}
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-8">
                        <div className="flex flex-wrap gap-2 max-w-xs">
                          {(mentor.skills || ['Leadership', 'Tech Strategy', 'Career Growth']).slice(0, 2).map(skill => (
                            <span key={skill} className="px-3 py-1 rounded-xl bg-blue-500/10 border border-blue-500/10 text-blue-400 text-[10px] font-black uppercase tracking-wider">
                              {skill}
                            </span>
                          ))}
                          {(mentor.skills?.length || 3) > 2 && <span className="text-[10px] text-slate-600 font-bold self-center">+{(mentor.skills?.length || 3) - 2}</span>}
                        </div>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <button 
                          onClick={() => handleRequestInteraction(mentor)}
                          disabled={connectingId === mentor.id}
                          className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-white font-black uppercase text-[10px] tracking-widest hover:bg-white hover:text-slate-900 transition-all group-hover:scale-105 active:scale-95 disabled:opacity-50 disabled:scale-100"
                        >
                          {connectingId === mentor.id ? 'Sending...' : 'Request Interaction'}
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredMentors.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-10 py-24 text-center">
                        <Users className="w-12 h-12 text-slate-800 mx-auto mb-6" />
                        <p className="text-slate-600 font-bold uppercase tracking-widest text-sm">No matches found in directory</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            {/* View More Button */}
            {filteredMentors.length > 5 && (
              <div className="mt-12 flex justify-center relative z-20">
                <button 
                  onClick={() => setIsTableExpanded(!isTableExpanded)}
                  className="flex items-center gap-3 px-10 py-5 rounded-[24px] bg-white/5 border border-white/10 text-white font-black uppercase text-xs tracking-[0.2em] hover:bg-blue-600 hover:border-blue-500 transition-all shadow-2xl group shadow-blue-500/5 h-16"
                >
                  {isTableExpanded ? 'Minimize Directory' : 'Explore Total Mentors'}
                  <ChevronDown className={`w-5 h-5 transition-transform duration-500 ${isTableExpanded ? 'rotate-180' : ''}`} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
