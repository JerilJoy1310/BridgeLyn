import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  MapPin, 
  Briefcase, 
  Star, 
  Calendar, 
  Clock, 
  MessageCircle, 
  ChevronRight,
  Search,
  ExternalLink,
  ShieldCheck,
  Building2,
  Zap
} from 'lucide-react';
import { db, auth } from '../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

interface Mentor {
  id: string;
  displayName?: string;
  email: string;
  company?: string;
  title?: string;
  role: string;
  status: 'online' | 'offline';
  expertise?: string[];
  availabilitySlots?: string[];
}

export default function MentorDirectory() {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const unsubAuth = auth.onAuthStateChanged((user) => {
      if (user) {
        const q = query(collection(db, 'users'), where('role', '==', 'mentor'));
        const unsub = onSnapshot(q, (snap) => {
          const list = snap.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as Mentor[];
          // Sort by rank ascending (1 is top), fallback to 999999 for unranked/0
          setMentors(list.sort((a: any, b: any) => {
            const ra = a.rank === 0 || a.rank === undefined ? 999999 : a.rank;
            const rb = b.rank === 0 || b.rank === undefined ? 999999 : b.rank;
            return ra - rb;
          }));
          setLoading(false);
        }, (err) => {
          const errorMsg = err.message.toLowerCase();
          if (errorMsg.includes('quota exceeded') || errorMsg.includes('resource-exhausted')) {
            console.warn("MentorDirectory: Quota exceeded, directory updates paused.");
          } else {
            console.warn("MentorDirectory: Snapshot error", err);
          }
          setLoading(false);
        });
        return () => unsub();
      } else {
        setLoading(false);
      }
    });
    return () => unsubAuth();
  }, []);

  const filteredMentors = mentors.filter(m => 
    (m.displayName || m.email).toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.expertise?.some(e => e.toLowerCase().includes(searchTerm.toLowerCase()))
  ).slice(0, 20);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <Users className="w-8 h-8 text-blue-500" />
            Mentor <span className="text-blue-400">Node</span> Registry
          </h2>
          <p className="text-slate-500 text-sm mt-1 font-medium italic">"Real-time visibility into our verified industry connection matrix"</p>
        </div>

        <div className="relative w-full md:w-96 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-hover:text-blue-400 transition-colors" />
          <input 
            type="text" 
            placeholder="Search by name, company, or expertise..."
            className="w-full pl-12 pr-6 py-4 bg-white/5 border border-white/10 rounded-[24px] text-white outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-slate-600"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-[#020617]/50 rounded-[40px] border border-white/5 overflow-hidden backdrop-blur-xl shadow-2xl">
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Mentor / Identity</th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Organization / Role</th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Domain Expertise</th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Node Status</th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Availability</th>
                <th className="px-8 py-6"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              <AnimatePresence mode="popLayout">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={6} className="px-8 py-10">
                        <div className="h-4 bg-white/5 rounded-full w-3/4 mx-auto" />
                      </td>
                    </tr>
                  ))
                ) : filteredMentors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-4 text-slate-500">
                        <Users className="w-12 h-12 opacity-20" />
                        <p className="font-bold tracking-widest uppercase text-xs">No matching nodes found in directory</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredMentors.map((mentor, index) => (
                    <motion.tr 
                      key={mentor.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="group hover:bg-blue-600/5 transition-all"
                    >
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 flex items-center justify-center text-white font-bold text-xl uppercase shadow-lg">
                              {(mentor.displayName || mentor.email)[0]}
                            </div>
                            {mentor.status === 'online' && (
                              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#020617] shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-white text-sm flex items-center gap-2">
                              {mentor.displayName || mentor.email.split('@')[0]}
                              <ShieldCheck className="w-3 h-3 text-blue-400" />
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">{mentor.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-slate-300 font-bold text-xs uppercase tracking-tight">
                            <Building2 className="w-3.5 h-3.5 text-blue-500" />
                            {mentor.company || 'Autonomous Expert'}
                          </div>
                          <div className="flex items-center gap-2 text-slate-500 font-medium text-[10px] uppercase tracking-widest">
                            <Briefcase className="w-3.5 h-3.5" />
                            {mentor.title || 'Senior Consultant'}
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-wrap gap-2 max-w-[200px]">
                          {(mentor.expertise || ['Mentorship', 'Strategy']).map((exp, i) => (
                            <span key={i} className="px-2 py-0.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[8px] font-black uppercase tracking-widest">
                              {exp}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full font-black uppercase text-[8px] tracking-[0.2em] border ${
                          mentor.status === 'online' 
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                            : 'bg-red-500/10 border-red-500/20 text-red-500'
                        }`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${mentor.status === 'online' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                          {mentor.status}
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="space-y-2">
                          <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                            <Clock className="w-3 h-3 text-indigo-400" /> Pulse Slots
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {mentor.availabilitySlots && mentor.availabilitySlots.length > 0 ? (
                              mentor.availabilitySlots.slice(0, 2).map((slot, i) => (
                                <div key={i} className="px-2 py-1 rounded-md bg-white/5 border border-white/10 text-[9px] text-indigo-300 font-mono">
                                  {slot}
                                </div>
                              ))
                            ) : (
                              <span className="text-[9px] text-slate-600 italic font-medium">On-demand only</span>
                            )}
                            {mentor.availabilitySlots && mentor.availabilitySlots.length > 2 && (
                              <span className="text-[9px] text-slate-500 font-bold">+{mentor.availabilitySlots.length - 2}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <button className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:bg-blue-600 hover:text-white hover:border-blue-500 transition-all group/btn shadow-xl active:scale-95">
                          <Zap className="w-5 h-5 group-hover/btn:fill-current" />
                        </button>
                      </td>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
        <div className="px-8 py-6 border-t border-white/5 bg-white/[0.01] flex justify-between items-center">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-500 animate-pulse" /> Data Refresh: 2.4s Sync
          </div>
          <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
            Showing {filteredMentors.length} of {mentors.length} Nodes
          </div>
        </div>
      </div>
    </div>
  );
}
