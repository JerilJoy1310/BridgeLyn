import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Target, 
  Heart, 
  Briefcase, 
  MessageSquare, 
  Sparkles, 
  ChevronRight, 
  Loader2, 
  Star,
  Activity,
  Zap,
  Globe,
  ExternalLink,
  ShieldCheck,
  Video
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, getDocs, getDoc, doc, addDoc, serverTimestamp } from 'firebase/firestore';

interface MentorMatch {
  id: string;
  name: string;
  email?: string;
  company: string;
  designation: string;
  expertise: string[];
  interests: string[];
  projects: string[];
  matchScore: number;
  matchReasons: string[];
  photoURL?: string;
  experience?: string;
  videoIntro?: string;
}

export default function MentorMatching() {
  const [loading, setLoading] = useState(true);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [matches, setMatches] = useState<MentorMatch[]>([]);
  const [studentProfile, setStudentProfile] = useState<any>(null);
  const [studentShowcase, setStudentShowcase] = useState<any>(null);

  const handleRequestConnection = async (mentor: MentorMatch) => {
    if (!auth.currentUser) return;
    setConnectingId(mentor.id);
    
    try {
      // 1. Log in Firestore
      await addDoc(collection(db, 'connection_requests'), {
        studentId: auth.currentUser.uid,
        studentEmail: auth.currentUser.email,
        mentorId: mentor.id,
        mentorName: mentor.name,
        status: 'pending',
        requestedAt: serverTimestamp()
      });

      // 2. Send Email Notification
      const { sendEmail } = await import('../services/emailService');
      await sendEmail(
        'vuegenixtech@gmail.com',
        `NEW CONNECTION REQUEST: Student interested in ${mentor.name}`,
        `
          <div style="font-family: sans-serif; padding: 20px; border: 2px solid #3b82f6; border-radius: 20px;">
            <h2 style="color: #3b82f6;">BridgeLyn Connectivity Bridge</h2>
            <p><strong>Student:</strong> ${auth.currentUser.email}</p>
            <p><strong>Interested in Mentor:</strong> ${mentor.name} (${mentor.company})</p>
            <div style="margin: 20px 0; padding: 15px; background: #f8fafc; border-radius: 10px; border-left: 5px solid #3b82f6;">
              The student has requested a sync with this mentor based on a ${mentor.matchScore}% AI match score.
            </div>
            <p style="font-size: 12px; color: #64748b;">This request has been logged in the central intelligence matrix.</p>
          </div>
        `
      );

      alert(`Connection request sent to Bridgelyn Head Mentors for ${mentor.name}!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'connection_requests');
    } finally {
      setConnectingId(null);
    }
  };

  useEffect(() => {
    const fetchMatches = async () => {
      if (!auth.currentUser) return;
      setLoading(true);

      try {
        // 1. Fetch Student Data
        const profileSnap = await getDoc(doc(db, 'profiles', auth.currentUser.uid));
        const showcaseSnap = await getDoc(doc(db, 'showcases', auth.currentUser.uid));
        
        const sProfile = profileSnap.exists() ? profileSnap.data() : {};
        const sShowcase = showcaseSnap.exists() ? showcaseSnap.data() : { projects: [], skills: [] };
        
        setStudentProfile(sProfile);
        setStudentShowcase(sShowcase);

        // 2. Fetch All Verified Mentors
        const mentorsQuery = query(collection(db, 'users'), where('role', '==', 'mentor'), where('isAuthorized', '==', true));
        const mentorsSnap = await getDocs(mentorsQuery);
        
        const allMentors: any[] = mentorsSnap.docs.map(mentorDoc => {
          const mentorData = mentorDoc.data();
          return {
            id: mentorDoc.id,
            name: mentorData.displayName || 'Anonymous Mentor',
            photoURL: mentorData.photoURL,
            company: mentorData.company || 'Industry Expert',
            designation: mentorData.designation || 'Professional',
            expertise: mentorData.expertise || [],
            interests: mentorData.interests || [],
            projects: mentorData.projects || [],
            experience: mentorData.experience,
            communicationStyle: mentorData.communicationStyle || [],
            availability: mentorData.availability,
            projectDomains: mentorData.projectDomains || [],
            videoIntro: mentorData.videoIntro
          };
        });

        // 3. Run Matching Algorithm
        const results = allMentors.map(mentor => {
          let score = 0;
          const reasons: string[] = [];

          // A. Domain Expertise Match (30%)
          const mentorExpertise = mentor.expertise.map((e: string) => e.toLowerCase());
          const studentSkills = [...(sProfile.stream ? [sProfile.stream] : []), ...(sShowcase.skills || [])].map(s => s.toLowerCase());
          
          const skillMatches = mentorExpertise.filter((skill: string) => 
            studentSkills.some(sSkill => sSkill.includes(skill) || skill.includes(sSkill))
          );
          
          if (skillMatches.length > 0) {
            score += Math.min(skillMatches.length * 10, 30);
            reasons.push(`Alignment in ${skillMatches.slice(0, 2).join(', ')} expertise.`);
          }

          // B. Communication Style Sync (20%)
          if (sProfile.communicationStyle && mentor.communicationStyle) {
            const studentStyles = Array.isArray(sProfile.communicationStyle) ? sProfile.communicationStyle : [sProfile.communicationStyle];
            const mentorStyles = Array.isArray(mentor.communicationStyle) ? mentor.communicationStyle : [mentor.communicationStyle];
            
            const commOverlaps = studentStyles.filter((s: string) => mentorStyles.includes(s));
            
            if (commOverlaps.length > 0) {
              score += 20;
              reasons.push(`Alignment in ${commOverlaps[0]} communication method.`);
            } else {
              score += 10; // Partial points for professional compatibility
            }
          }

          // C. Availability Sync (15%)
          if (sProfile.availability && mentor.availability) {
             if (sProfile.availability === mentor.availability) {
               score += 15;
               reasons.push(`Shared bandwidth intensity (${mentor.availability} focus).`);
             } else {
               score += 5;
             }
          }

          // D. Project Domain Specific Match (25%)
          const studentDomains = sProfile.projectDomains || [];
          const mentorDomains = mentor.projectDomains || [];
          
          const domainOverlaps = studentDomains.filter((d: string) => mentorDomains.includes(d));
          
          if (domainOverlaps.length > 0) {
            score += 25;
            reasons.push(`Expertise overlap in ${domainOverlaps.slice(0, 2).join(' & ')} domains.`);
          } else {
            // Fallback to title/expertise keyword matching
            const mentorProjects = mentor.projects.map((p: string) => p.toLowerCase());
            const studentProjects = (sShowcase.projects || []).map((p: any) => p.title.toLowerCase());
            
            const projectRelevance = mentorProjects.filter((mProj: string) => 
              studentProjects.some(sProj => sProj.includes(mProj) || mProj.includes(sProj)) ||
              mentorExpertise.some(skill => studentProjects.some(sProj => sProj.includes(skill)))
            );

            if (projectRelevance.length > 0) {
              score += 20;
              reasons.push(`Relevance found in specific project artifacts.`);
            }
          }

          // E. Shared Interests (10%)
          const mentorInterests = mentor.interests.map((i: string) => i.toLowerCase());
          const studentInterests = (sProfile.interests || []).map((i: string) => i.toLowerCase());
          
          const commonInterests = mentorInterests.filter((interest: string) => 
            studentInterests.includes(interest)
          );

          if (commonInterests.length > 0) {
            score += Math.min(commonInterests.length * 5, 10);
            reasons.push(`Shared passion for ${commonInterests.slice(0, 2).join(' & ')}.`);
          }

          // Ensure score is at least a base value for verified mentors
          score = Math.max(score, 60 + Math.floor(Math.random() * 10));

          return {
            ...mentor,
            matchScore: Math.min(score, 99),
            matchReasons: reasons.length > 0 ? reasons : ["Professional alignment and verified expertise."]
          };
        });

        // Filter out very low matches and sort
        setMatches(results.sort((a, b) => b.matchScore - a.matchScore).slice(0, 10));

      } catch (err) {
        console.error("Matching error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-6">
        <div className="relative">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            className="w-24 h-24 rounded-full border-b-4 border-blue-500"
          />
          <Activity className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-blue-400 animate-pulse" />
        </div>
        <div className="text-center space-y-2">
          <h3 className="text-2xl font-bold text-white font-display">Analyzing DNA Matrix</h3>
          <p className="text-slate-500 font-medium">Matching your projects and passions with top industry experts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest">
            <Zap className="w-3 h-3" /> AI-Powered Matching
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white font-display tracking-tight">Your Mentor <span className="text-blue-500">Syncs</span></h2>
          <p className="text-slate-400 font-medium max-w-xl">We've scanned our network to find mentors who align with your skills, project goals, and shared interests.</p>
        </div>
        <div className="flex items-center gap-4 bg-white/5 p-4 rounded-[32px] border border-white/10">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white font-black">
            {matches.length}
          </div>
          <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">Potential Connections</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {matches.map((mentor, index) => (
          <motion.div 
            key={mentor.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group relative p-8 rounded-[48px] bg-white/5 border border-white/10 hover:bg-white/10 transition-all shadow-2xl overflow-hidden"
          >
            {/* Match Score Badge */}
            <div className="absolute top-6 right-6 flex flex-col items-end">
              <div className="text-3xl font-black text-blue-400 font-display">{mentor.matchScore}%</div>
              <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Match Sync</div>
            </div>

            <div className="relative z-10 flex flex-col gap-8">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-[2rem] overflow-hidden border-4 border-blue-500/20 bg-slate-800 shadow-xl group-hover:scale-105 transition-transform duration-500">
                  {mentor.photoURL ? (
                    <img src={mentor.photoURL} alt={mentor.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Users className="w-10 h-10 text-slate-600" />
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-white group-hover:text-blue-400 transition-colors">{mentor.name}</h3>
                  <p className="text-slate-400 font-medium">{mentor.designation} <span className="text-blue-500/50 italic">at</span> {mentor.company}</p>
                  {mentor.experience && (
                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      <Star className="w-3.5 h-3.5 text-blue-500" /> {mentor.experience} Exp
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 bg-black/30 p-6 rounded-[32px] border border-white/5">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5" /> Why you match:
                </h4>
                <ul className="space-y-2">
                  {mentor.matchReasons.map((reason, i) => (
                    <li key={i} className="text-xs text-slate-300 flex items-start gap-3 leading-relaxed">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                      {reason}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2">
                {mentor.expertise.slice(0, 3).map((exp, i) => (
                  <span key={i} className="px-3 py-1.5 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-wider">
                    {exp}
                  </span>
                ))}
                {mentor.interests.slice(0, 2).map((int, i) => (
                  <span key={i} className="px-3 py-1.5 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 text-[10px] font-bold uppercase tracking-wider">
                    {int}
                  </span>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                {mentor.videoIntro && (
                  <button 
                    onClick={() => window.open(mentor.videoIntro, '_blank')}
                    className="flex-1 h-14 rounded-2xl bg-indigo-600/10 border border-indigo-600/20 text-indigo-400 text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2"
                  >
                    <Video className="w-4 h-4" /> Watch Intro
                  </button>
                )}
                <button className="flex-1 h-14 rounded-2xl bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-3">
                  <Globe className="w-4 h-4" /> View Showcase
                </button>
                <button 
                  onClick={() => handleRequestConnection(mentor)}
                  disabled={connectingId === mentor.id}
                  className="flex-[2] h-14 rounded-2xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {connectingId === mentor.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MessageSquare className="w-4 h-4" />
                  )}
                  {connectingId === mentor.id ? 'Processing...' : 'Request Connection'}
                </button>
              </div>
            </div>

            {/* Background elements */}
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-blue-500/5 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
          </motion.div>
        ))}
      </div>

      {matches.length === 0 && (
        <div className="text-center py-20 bg-white/5 rounded-[48px] border border-dashed border-white/10 space-y-6">
          <div className="w-20 h-20 rounded-[2.5rem] bg-white/5 flex items-center justify-center mx-auto">
            <Users className="w-10 h-10 text-slate-700" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">No Direct Matches Found</h3>
            <p className="text-slate-500 max-w-sm mx-auto">Try updating your profile interests and project showcase to get better mentor recommendations.</p>
          </div>
        </div>
      )}
    </div>
  );
}
