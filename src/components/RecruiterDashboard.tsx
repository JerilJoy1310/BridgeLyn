import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Filter, 
  Download, 
  User, 
  Zap, 
  Award, 
  ExternalLink,
  Bookmark,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  Mail,
  MoreVertical,
  Lock,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { auth, db } from '../firebase';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';

const MOCK_TALENT = [
  { id: '1', name: 'Alex Rivers', domain: 'Full Stack', xp: 4500, level: 8, location: 'San Francisco, CA', highlights: ['React Expert', 'AWS Architect'], college: 'Stanford University' },
  { id: '2', name: 'Sarah Chen', domain: 'AI / ML', xp: 5200, level: 9, location: 'Remote, India', highlights: ['TensorFlow', 'Python'], college: 'IIT Delhi' },
  { id: '3', name: 'James Wilson', domain: 'UI/UX Design', xp: 3800, level: 7, location: 'London, UK', highlights: ['Figma', 'Prototyping'], college: 'Royal College of Art' },
  { id: '4', name: 'Priya Sharma', domain: 'Cloud Security', xp: 4100, level: 8, location: 'Bangalore, India', highlights: ['Azure', 'Cybersecurity'], college: 'BITS Pilani' }
];

import { sendEmail, ADMIN_EMAIL } from '../services/emailService';

export default function RecruiterDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [domainFilter, setDomainFilter] = useState('All Domains');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsub = onSnapshot(doc(db, 'users', auth.currentUser.uid), (doc) => {
      if (doc.exists()) {
        setIsAuthorized(doc.data().isAuthorized === true);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleRequestAccess = async () => {
    if (!auth.currentUser) return;
    setRequesting(true);
    try {
      const recruiterEmail = auth.currentUser.email;
      const recruiterName = auth.currentUser.displayName || recruiterEmail?.split('@')[0];
      
      // Notify Admin
      await sendEmail(
        ADMIN_EMAIL,
        `DATA AUTH REQUEST: ${recruiterName}`,
        `
          <div style="font-family: sans-serif; padding: 20px; color: #020617;">
            <h2 style="color: #2563eb;">New Recruiter Authorization Request</h2>
            <p><strong>Recruiter Name:</strong> ${recruiterName}</p>
            <p><strong>Recruiter Email:</strong> ${recruiterEmail}</p>
            <p><strong>Request Date:</strong> ${new Date().toLocaleString()}</p>
            <div style="margin-top: 30px; padding: 15px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #f8fafc;">
              <p>To authorize this recruiter, please navigate to your Admin Portal and click "Authorize Recruiter".</p>
              <a href="${window.location.origin}/dashboard?tab=admin_portal" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">Authorize Click Here</a>
            </div>
          </div>
        `
      );

      setShowPopup(true);
    } catch (err) {
      console.error("Auth request failed:", err);
    } finally {
      setRequesting(false);
    }
  };

  const filteredTalent = MOCK_TALENT.filter(t => 
    (domainFilter === 'All Domains' || t.domain === domainFilter) &&
    (t.name.toLowerCase().includes(searchTerm.toLowerCase()) || t.college.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const exportData = async () => {
    if (!isAuthorized) {
      alert("Access Denied. Please reach out to admin department for data authorization.");
      return;
    }
    const csvHeader = "Name,Domain,XP,Level,Location,College\n";
    const csvRows = filteredTalent.map(t => `${t.name},${t.domain},${t.xp},${t.level},${t.location},${t.college}`).join("\n");
    const csvContent = "data:text/csv;charset=utf-8," + csvHeader + csvRows;
    
    // Notify Supreme Authority with the data
    await sendEmail(
      ADMIN_EMAIL,
      `DATA EXPORT ALERT: Recruiter ${auth.currentUser?.email}`,
      `
        <div style="font-family: sans-serif; padding: 20px; color: #020617;">
          <h2 style="color: #ef4444;">Restricted Data Exported</h2>
          <p><strong>Recruiter:</strong> ${auth.currentUser?.email}</p>
          <p><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
          <h3 style="margin-top: 20px;">Exported Payload:</h3>
          <pre style="background: #f1f5f9; padding: 15px; border-radius: 8px; font-size: 11px;">${csvHeader}${csvRows}</pre>
        </div>
      `
    );

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "bridgelyn_talent_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-2 text-center md:text-left">
          <h2 className="text-4xl md:text-5xl font-bold text-white font-display tracking-tight uppercase">Talent <span className="text-blue-500">Explorer</span></h2>
          <p className="text-slate-400 font-medium italic">Discover verified elite candidates with verified XP scores.</p>
        </div>
        {!isAuthorized ? (
          <button 
            onClick={handleRequestAccess}
            disabled={requesting}
            className="flex items-center gap-2 px-8 py-4 rounded-2xl bg-amber-600 text-white text-xs font-black uppercase tracking-widest hover:bg-amber-500 transition-all shadow-xl shadow-amber-600/20"
          >
            {requesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            Request Data Access
          </button>
        ) : (
          <button 
            onClick={exportData}
            className="flex items-center gap-2 px-8 py-4 rounded-2xl bg-emerald-600 text-white text-xs font-black uppercase tracking-widest hover:bg-emerald-500 transition-all shadow-xl shadow-emerald-500/20"
          >
            <Download className="w-4 h-4" /> Download Records
          </button>
        )}
      </div>

      <AnimatePresence>
        {showPopup && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="p-8 rounded-[32px] bg-white/10 border border-white/20 backdrop-blur-2xl text-center space-y-4"
          >
            <div className="w-16 h-16 rounded-2xl bg-blue-600/10 flex items-center justify-center text-blue-400 mx-auto">
              <Mail className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-white">Access Pending</h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Authorization request sent to <strong>vuegenixtech@gmail.com</strong>. Access granted notifications will appear here once approved. Please reach out to the admin department for immediate data needs.
            </p>
            <button onClick={() => setShowPopup(false)} className="px-6 py-2 rounded-xl bg-white/5 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white/10">Dismiss</button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col md:flex-row gap-6">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input 
            type="text" 
            placeholder="Search by candidate name, college, or keywords..."
            className="w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <select 
            className="appearance-none w-full md:w-64 pl-12 pr-10 py-4 rounded-2xl bg-white/5 border border-white/10 text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm cursor-pointer"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
          >
            <option>All Domains</option>
            <option>Full Stack</option>
            <option>AI / ML</option>
            <option>Cloud Security</option>
            <option>UI/UX Design</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {filteredTalent.map((candidate) => (
          <motion.div 
            key={candidate.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl group hover:bg-white/10 transition-all"
          >
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-3xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <User className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors uppercase tracking-tight">{candidate.name}</h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Verified Talent Pool
                  </div>
                </div>
              </div>
              <button className="p-3 rounded-2xl bg-white/5 text-slate-400 hover:text-white transition-colors">
                <Bookmark className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <div className="text-[10px] font-black uppercase text-slate-500 mb-1">XP Score</div>
                <div className="text-xl font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-500" /> {candidate.xp}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <div className="text-[10px] font-black uppercase text-slate-500 mb-1">Domain</div>
                <div className="text-sm font-bold text-white">{candidate.domain}</div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {candidate.highlights.map((tag, i) => (
                  <span key={i} className="px-3 py-1 rounded-lg bg-blue-600/10 text-blue-400 text-[10px] font-bold uppercase tracking-widest border border-blue-500/10">
                    {tag}
                  </span>
                ))}
              </div>
              <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-yellow-500" /> {candidate.college}
              </div>
            </div>

            <div className="mt-8 flex gap-3 pt-6 border-t border-white/5">
              <button className="flex-1 py-3.5 rounded-2xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2">
                Portfolio <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button className="px-6 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-white text-xs font-bold hover:bg-white/10 transition-all flex items-center justify-center">
                <Mail className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
      
      {filteredTalent.length === 0 && (
        <div className="py-20 text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-600">
            <Search className="w-10 h-10" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white mb-2">No Candidates Found</h3>
            <p className="text-slate-500">Try adjusting your filters or search terms.</p>
          </div>
        </div>
      )}
    </div>
  );
}
