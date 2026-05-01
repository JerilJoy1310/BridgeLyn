import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Search, 
  Filter, 
  Download, 
  Bookmark, 
  ExternalLink, 
  Star, 
  Award,
  Briefcase,
  GraduationCap,
  ChevronDown,
  X,
  CheckCircle2,
  Lock,
  Globe,
  Cpu,
  Brain,
  Shield
} from 'lucide-react';
import { db } from '../firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { useCollection } from 'react-firebase-hooks/firestore';
import { sendEmail } from '../services/emailService';

interface StudentProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  designation: string;
  collegeName: string;
  stream: string;
  cgpa: string;
  xp?: number;
  skills?: string[];
  photoURL?: string;
  verified?: boolean;
  projects?: any[];
}

export default function RecruiterDashboard({ user, onViewShowcase }: { user: any, onViewShowcase?: (uid: string) => void }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [selectedSkill, setSelectedSkill] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [minXP, setMinXP] = useState(0);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [requestingAccessId, setRequestingAccessId] = useState<string | null>(null);

  // Fetch approved access for this recruiter
  const [accessValue] = useCollection(
    query(collection(db, 'access_requests'), where('requesterId', '==', user?.uid), where('status', '==', 'approved'))
  );

  const approvedAccessIds = useMemo(() => {
    return accessValue?.docs.map(doc => doc.data().targetUserId) || [];
  }, [accessValue]);

  const [profilesValue, loading] = useCollection(
    query(collection(db, 'profiles'), where('role', '==', 'student'))
  );

  const students = useMemo(() => {
    return profilesValue?.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as StudentProfile[] || [];
  }, [profilesValue]);

  // Aggregate all unique skills for filter
  const allSkills = useMemo(() => {
    const skills = new Set<string>();
    students.forEach(s => s.skills?.forEach(sk => skills.add(sk)));
    return Array.from(skills).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchSearch = s.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          s.collegeName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          s.stream?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDomain = selectedDomain === 'All' || s.stream === selectedDomain;
      const matchSkill = selectedSkill === 'All' || s.skills?.includes(selectedSkill);
      const matchLevel = selectedLevel === 'All' || s.designation === selectedLevel;
      const matchXP = (s.xp || 0) >= minXP;
      return matchSearch && matchDomain && matchXP && matchSkill && matchLevel;
    });
  }, [students, searchTerm, selectedDomain, selectedSkill, selectedLevel, minXP]);

  const handleExportCSV = () => {
    if (filteredStudents.length === 0) return;
    
    const headers = ['Identity (Redacted if No Access)', 'Email', 'College', 'Stream', 'CGPA', 'XP Score'];
    const rows = filteredStudents.map(s => {
      const hasAccess = approvedAccessIds.includes(s.id);
      return [
        hasAccess ? s.name : `STUDENT_${s.id.slice(0, 6)}`,
        hasAccess ? s.email : 'HIDDEN',
        hasAccess ? s.collegeName : 'REDACTED_INSTITUTE',
        s.stream,
        s.cgpa,
        s.xp || 0
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `bridgelyn_talent_intelligence_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRequestAccess = async (studentId: string) => {
    setRequestingAccessId(studentId);
    try {
      const student = students.find(s => s.id === studentId);
      await addDoc(collection(db, 'access_requests'), {
        requesterId: user.uid,
        requesterEmail: user.email,
        targetUserId: studentId,
        targetUserName: student?.name || 'Unknown Student',
        status: 'pending',
        timestamp: serverTimestamp(),
        type: 'recruiter_insight'
      });
      
      // Notify Admin
      await sendEmail(
        'vuegenixtech@gmail.com',
        `URGENT: Recruiter Insight Access Request [${user.email}]`,
        `
        <div style="font-family: sans-serif; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; background: #ffffff;">
          <div style="background: #4f46e5; color: white; padding: 12px 24px; border-radius: 99px; display: inline-block; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 24px;">Security Governance</div>
          <h2 style="color: #0f172a; margin-top: 0; font-size: 24px;">New Access Request</h2>
          <p style="color: #475569; line-height: 1.6;">Recruiter <strong>${user.email}</strong> is requesting identity decryption access for student <strong>${student?.name || studentId}</strong>.</p>
          <div style="margin-top: 32px;">
            <a href="${window.location.origin}/admin" style="background: #4f46e5; color: white; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">Approve Access in Dashboard</a>
          </div>
        </div>
        `
      );
      
      alert('Access request dispatched to Security Governance.');
    } catch (err) { console.error(err); }
    finally { setRequestingAccessId(null); }
  };

  const toggleBookmark = (id: string) => {
    setBookmarkedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  return (
    <div className="space-y-10">
      {/* Recruiter Header */}
      <div className="relative p-12 rounded-[50px] bg-gradient-to-br from-slate-900 to-indigo-900 overflow-hidden shadow-2xl border border-white/5">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
        <div className="relative z-10 space-y-6">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-[10px] font-black uppercase tracking-widest backdrop-blur-md">
              <Shield className="w-4 h-4 text-blue-300" /> High-Resolution Talent Feed
            </div>
            <div className="flex gap-4">
               <button 
                onClick={handleExportCSV}
                className="px-6 py-2.5 rounded-2xl bg-white text-slate-900 text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all flex items-center gap-2 shadow-xl"
               >
                 <Download className="w-4 h-4" /> Export Intelligence
               </button>
            </div>
          </div>
          <h2 className="text-5xl font-bold text-white font-display tracking-tight">Talent <span className="text-blue-400">Intelligence</span> Matrix</h2>
          <p className="text-slate-400 max-w-2xl font-medium">Student identities are masked by default. Request access to decrypt PII and view full verification logs.</p>
        </div>
      </div>

      {/* Control Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
        <div className="lg:col-span-2 relative group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
          <input 
            type="text" 
            placeholder="Identity scan..."
            className="w-full pl-14 pr-6 py-5 bg-white/5 border border-white/10 rounded-[32px] text-white text-sm outline-none focus:ring-4 focus:ring-blue-500/20 transition-all font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="relative group">
          <select 
            className="w-full px-6 py-5 bg-white/5 border border-white/10 rounded-[32px] text-white text-sm outline-none appearance-none cursor-pointer font-medium"
            value={selectedDomain}
            onChange={(e) => setSelectedDomain(e.target.value)}
          >
            <option value="All">All Domains</option>
            {Array.from(new Set(students.map(s => s.stream))).filter(Boolean).map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
        </div>

        <div className="relative group">
          <select 
            className="w-full px-6 py-5 bg-white/5 border border-white/10 rounded-[32px] text-white text-sm outline-none appearance-none cursor-pointer font-medium"
            value={selectedSkill}
            onChange={(e) => setSelectedSkill(e.target.value)}
          >
            <option value="All">Technical Skills</option>
            {allSkills.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
        </div>

        <div className="relative group">
          <select 
            className="w-full px-6 py-5 bg-white/5 border border-white/10 rounded-[32px] text-white text-sm outline-none appearance-none cursor-pointer font-medium"
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
          >
            <option value="All">Experience</option>
            <option value="Intern">Intern</option>
            <option value="Junior">Junior</option>
            <option value="Senior">Senior</option>
            <option value="Lead">Lead</option>
          </select>
          <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
        </div>

        <div className="flex items-center gap-4 px-8 py-5 bg-white/5 border border-white/10 rounded-[32px]">
          <Star className="w-5 h-5 text-amber-500" />
          <div className="flex-1">
            <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">
              <span>Threshold XP</span>
              <span className="text-white">{minXP}+</span>
            </div>
            <input 
              type="range" min="0" max="2000" step="100"
              className="w-full accent-blue-500 h-1 bg-white/10 rounded-full"
              value={minXP}
              onChange={(e) => setMinXP(parseInt(e.target.value))}
            />
          </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {loading ? (
          <div className="col-span-full py-20 text-center">
            <Cpu className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
            <p className="text-slate-400 font-medium">Decrypting Talent Nodes...</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="col-span-full py-20 text-center border-2 border-dashed border-white/5 rounded-[40px]">
            <Search className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-500 font-medium italic">Calibration failed. Change your search parameters.</p>
          </div>
        ) : (
          filteredStudents.map((student) => {
            const hasAccess = approvedAccessIds.includes(student.id);
            
            return (
              <motion.div 
                key={student.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`group relative p-8 rounded-[40px] border transition-all ${
                  hasAccess 
                    ? 'bg-blue-600/5 border-blue-500/20' 
                    : 'bg-white/5 border-white/10'
                }`}
              >
                {!hasAccess && (
                  <div className="absolute top-6 left-6 z-10">
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/10 text-[8px] font-black text-slate-400 uppercase tracking-widest">
                      <Lock className="w-3 h-3" /> Redacted identity
                    </div>
                  </div>
                )}

                <div className="flex justify-between items-start mb-6">
                  <div className={`w-20 h-20 rounded-[28px] overflow-hidden border-2 transition-colors ${
                    hasAccess ? 'border-blue-500Shadow shadow-blue-500/20' : 'border-white/5'
                  }`}>
                    {hasAccess && student.photoURL ? (
                      <img src={student.photoURL} alt="Scholar" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-slate-800 flex items-center justify-center text-slate-600">
                        <Users className="w-8 h-8 opacity-40" />
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={() => toggleBookmark(student.id)}
                    className={`p-3 rounded-2xl transition-all ${bookmarkedIds.includes(student.id) ? 'bg-amber-500 text-white' : 'bg-white/5 text-slate-500 hover:text-white'}`}
                  >
                    <Bookmark className={`w-5 h-5 ${bookmarkedIds.includes(student.id) ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className={`text-xl font-bold transition-all ${
                        hasAccess ? 'text-white' : 'text-slate-400 blur-[4px]'
                      }`}>
                        {hasAccess ? student.name : 'HIDDEN IDENTITY'}
                      </h4>
                      {student.verified && <CheckCircle2 className="w-4 h-4 text-blue-500" />}
                    </div>
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em]">{student.designation || 'Scholar'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-3xl bg-black/40 border border-white/5 space-y-1">
                      <div className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Verified XP</div>
                      <div className="text-sm font-bold text-blue-400">{student.xp || 0}</div>
                    </div>
                    <div className="p-4 rounded-3xl bg-black/40 border border-white/5 space-y-1">
                      <div className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Domain Fit</div>
                      <div className="text-sm font-bold text-emerald-400 truncate">{student.stream}</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <GraduationCap className="w-4 h-4 text-indigo-500" />
                      <span className={`truncate ${!hasAccess && 'blur-[3px]'}`}>
                        {hasAccess ? student.collegeName : 'University Redacted'}
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {student.skills?.slice(0, 3).map(skill => (
                        <span key={skill} className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-[8px] font-bold text-slate-500 uppercase tracking-wider">
                          {skill}
                        </span>
                      ))}
                      {student.skills && student.skills.length > 3 && (
                        <span className="text-[8px] text-slate-600 font-bold">+{student.skills.length - 3}</span>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 flex gap-3">
                    {hasAccess ? (
                      <>
                        <button 
                          onClick={() => onViewShowcase?.(student.id)}
                          className="flex-1 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Dossier
                        </button>
                        <button className="flex-1 py-3.5 rounded-2xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20">
                          Shortlist
                        </button>
                      </>
                    ) : (
                      <button 
                        onClick={() => handleRequestAccess(student.id)}
                        disabled={requestingAccessId === student.id}
                        className="w-full py-4 rounded-2xl bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500 transition-all flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/20 disabled:opacity-50"
                      >
                        {requestingAccessId === student.id ? (
                          <Cpu className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" /> Request Decryption Access
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
