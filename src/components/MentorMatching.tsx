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
  Video,
  X,
  Cpu,
  CheckCircle2,
  Phone,
  MapPin,
  Calendar,
  Clock
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, getDocs, getDoc, doc, addDoc, serverTimestamp } from 'firebase/firestore';
import { getMentorSkillMatch } from '../lib/gemini';
import { Notification, NotificationType } from './Notification';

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
  const [selectedMentor, setSelectedMentor] = useState<MentorMatch | null>(null);
  const [requestMessage, setRequestMessage] = useState('');
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);
  const [aiMatches, setAiMatches] = useState<Record<string, any>>({});
  const [isAiCalculating, setIsAiCalculating] = useState(false);

  // Connection Choice States
  const [connectType, setConnectType] = useState<'virtual' | 'phone' | 'inperson'>('virtual');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('10:00 AM - 12:00 PM');

  const handleAIReview = async (topMatches: MentorMatch[]) => {
    if (!studentProfile || !studentShowcase || topMatches.length === 0) return;
    
    setIsAiCalculating(true);
    const newAiMatches: Record<string, any> = {};
    
    try {
      // Run AI match for top 3 mentors to manage quota/latency
      const top3 = topMatches.slice(0, 3);
      for (const mentor of top3) {
        const aiResult = await getMentorSkillMatch(studentProfile, studentShowcase, mentor);
        newAiMatches[mentor.id] = aiResult;
      }
      setAiMatches(newAiMatches);
    } catch (err) {
      console.error("AI Matching failed:", err);
    } finally {
      setIsAiCalculating(false);
    }
  };

  const handleCloseModal = () => {
    setSelectedMentor(null);
    setRequestMessage('');
  };

  const handleRequestConnection = async () => {
    if (!auth.currentUser || !selectedMentor) return;
    setConnectingId(selectedMentor.id);
    
    try {
      const displayType = connectType === 'virtual' ? 'Google Meet Virtual' : connectType === 'phone' ? 'Phone Connect' : 'In-Person Meet';

      // 1. Log in Firestore (goes to admin first, then assigned to mentor)
      await addDoc(collection(db, 'connection_requests'), {
        studentId: auth.currentUser.uid,
        studentEmail: auth.currentUser.email,
        studentName: auth.currentUser.displayName || auth.currentUser.email,
        mentorId: selectedMentor.id,
        mentorName: selectedMentor.name,
        type: connectType,
        phoneNumber: connectType === 'phone' ? phoneNumber : '',
        bookingDate: connectType === 'inperson' ? bookingDate : '',
        bookingTime: connectType === 'inperson' ? bookingTime : '',
        message: requestMessage,
        adminStatus: 'pending', // Awaiting Admin Review
        status: 'pending_admin', // Hidden from mentor initially
        requestedAt: serverTimestamp()
      });

      // 2. Create System Notification for Super Admin
      await addDoc(collection(db, 'system_notifications'), {
        title: 'New Mentor Connection Request',
        message: `${auth.currentUser.displayName || auth.currentUser.email} requested a ${displayType} with ${selectedMentor.name}.`,
        type: 'mentor_request',
        studentId: auth.currentUser.uid,
        mentorId: selectedMentor.id,
        createdAt: serverTimestamp(),
        read: false
      });

      // 3. Send Email Notification
      const { sendEmail } = await import('../services/emailService');
      await sendEmail(
        'vuegenixtech@gmail.com',
        `[ADMIN ROUTING] MENTOR SYNC REQUEST: Connection invited for ${selectedMentor.name}`,
        `
          <div style="font-family: 'Inter', sans-serif; padding: 40px; background-color: #020617; color: #f8fafc; border-radius: 32px; max-width: 600px; margin: 0 auto;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #3b82f6; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.025em;">BridgeLyn <span style="color: #60a5fa;">Sync Registry</span></h1>
              <p style="color: #94a3b8; font-size: 14px; margin-top: 8px;">Automated Connectivity Protocol</p>
            </div>
            
            <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(59,130,246,0.2); padding: 30px; border-radius: 24px; margin-bottom: 24px;">
              <p style="margin: 0 0 10px 0; color: #94a3b8; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em;">Request Origin</p>
              <p style="margin: 0; font-size: 18px; font-weight: 600;">${auth.currentUser.email}</p>
            </div>

            <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); padding: 30px; border-radius: 24px; margin-bottom: 24px;">
              <p style="margin: 0 0 10px 0; color: #94a3b8; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em;">Target Mentor</p>
              <p style="margin: 0; font-size: 18px; font-weight: 600;">${selectedMentor.name}</p>
              <p style="margin: 4px 0 0 0; color: #60a5fa; font-size: 14px;">${selectedMentor.designation} at ${selectedMentor.company}</p>
              <p style="margin: 8px 0 0 0; color: #f59e0b; font-size: 13px;"><strong>Requested Stage:</strong> ${displayType}</p>
              ${connectType === 'phone' ? `<p style="margin: 4px 0 0 0; color: #94a3b8; font-size: 13px;"><strong>Phone:</strong> ${phoneNumber}</p>` : ''}
              ${connectType === 'inperson' ? `<p style="margin: 4px 0 0 0; color: #94a3b8; font-size: 13px;"><strong>Proposed Details:</strong> ${bookingDate} | ${bookingTime}</p>` : ''}
              <div style="margin-top: 10px; background: rgba(59,130,246,0.1); padding: 4px 12px; border-radius: 12px; display: inline-block; font-size: 12px; color: #3b82f6; font-weight: 700;">
                ${selectedMentor.matchScore}% Match Accuracy
              </div>
            </div>

            <div style="background: #3b82f6; padding: 30px; border-radius: 24px;">
              <p style="margin: 0 0 10px 0; color: rgba(255,255,255,0.7); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em;">Invitation Note</p>
              <p style="margin: 0; font-size: 16px; line-height: 1.6; font-style: italic; color: #ffffff;">"${requestMessage || 'No personal note provided.'}"</p>
            </div>

            <p style="text-align: center; color: #475569; font-size: 11px; margin-top: 40px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;">
              Logged in Connectivity Bridge • AI Studio Build
            </p>
          </div>
        `
      );

      setNotification({ message: 'Sync request dispatched to Bridgelyn Admin Queue', type: 'success' });
      handleCloseModal();
    } catch (err) {
      setNotification({ message: 'Transmission failure: Request in queue', type: 'error' });
      console.error(err);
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
        const topMatches = results.sort((a, b) => b.matchScore - a.matchScore).slice(0, 10);
        setMatches(topMatches);

        // Run AI analysis on top matches
        if (topMatches.length > 0) {
          handleAIReview(topMatches);
        }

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
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>
      {/* Connection Request Modal */}
      <AnimatePresence>
        {selectedMentor && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 bg-[#020617]/90 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-slate-900 border border-white/10 rounded-[30px] w-full max-w-lg overflow-hidden flex flex-col shadow-2xl"
            >
              <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600/20 flex items-center justify-center">
                    <MessageSquare className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white tracking-tight">Sync Initiative</h3>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest line-clamp-1 italic">{selectedMentor.name}</p>
                  </div>
                </div>
                <button onClick={handleCloseModal} className="p-2.5 hover:bg-white/10 rounded-xl transition-all">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6 overflow-y-auto max-h-[70vh]">
                {/* 3 stages choice */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">Choose Integration Step</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setConnectType('virtual')}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-all ${connectType === 'virtual' ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-black/25 border-white/5 text-slate-500 hover:bg-white/5'}`}
                    >
                      <Video className="w-4 h-4" />
                      <span className="text-[9px] font-black uppercase tracking-wider">1. Virtual</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConnectType('phone')}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-all ${connectType === 'phone' ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-black/25 border-white/5 text-slate-500 hover:bg-white/5'}`}
                    >
                      <Phone className="w-4 h-4" />
                      <span className="text-[9px] font-black uppercase tracking-wider">2. Phone</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConnectType('inperson')}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-all ${connectType === 'inperson' ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-black/25 border-white/5 text-slate-500 hover:bg-white/5'}`}
                    >
                      <MapPin className="w-4 h-4" />
                      <span className="text-[9px] font-black uppercase tracking-wider">3. In-Person</span>
                    </button>
                  </div>
                </div>

                {/* Conditional Fields */}
                {connectType === 'phone' && (
                  <div className="space-y-1 animate-fadeIn">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">Your Mobile Number (Phone Connect)</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 XXXXX XXXXX"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                )}

                {connectType === 'inperson' && (
                  <div className="grid grid-cols-2 gap-3 animate-fadeIn">
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">Proposed Calendar Date</label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                        <input
                          type="date"
                          required
                          value={bookingDate}
                          onChange={(e) => setBookingDate(e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-xl py-2.5 pl-9 pr-4 text-[10px] text-white outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">Time Slot</label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                        <select
                          value={bookingTime}
                          onChange={(e) => setBookingTime(e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-xl py-2.5 pl-9 pr-4 text-[10px] text-white outline-none focus:ring-1 focus:ring-blue-500 appearance-none"
                        >
                          <option value="10:00 AM - 12:00 PM">10:00 AM - 12:00 PM</option>
                          <option value="12:00 PM - 02:00 PM">12:00 PM - 02:00 PM</option>
                          <option value="02:00 PM - 04:00 PM">02:00 PM - 04:00 PM</option>
                          <option value="04:00 PM - 06:00 PM">04:00 PM - 06:00 PM</option>
                          <option value="06:00 PM - 08:00 PM">06:00 PM - 08:00 PM</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">Personalize Invitation</label>
                    <span className="text-[8px] font-medium text-blue-500/50 uppercase tracking-widest italic font-mono">Requires Admin Alignment</span>
                  </div>
                  <textarea 
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    className="w-full px-5 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:ring-1 focus:ring-blue-500 text-xs font-medium h-24 resize-none transition-all"
                    placeholder="Briefly explain your interest in connecting with this mentor..."
                  />
                </div>

                <button 
                  onClick={handleRequestConnection}
                  disabled={connectingId === selectedMentor.id || (connectType === 'phone' && !phoneNumber) || (connectType === 'inperson' && !bookingDate)}
                  className="w-full py-3.5 rounded-2xl bg-blue-600 text-white font-black uppercase tracking-widest text-[9px] hover:bg-blue-500 transition-all shadow-xl flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {connectingId === selectedMentor.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      Send to Admin for Assignment
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 p-4 md:p-0">
        <div className="space-y-3 md:space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest">
            <Zap className="w-3 h-3" /> AI-Powered Matching
          </div>
          <h2 className="text-3xl md:text-5xl font-bold text-white font-display tracking-tight leading-tight">Your Mentor <span className="text-blue-500">Syncs</span></h2>
          <p className="text-slate-400 font-medium max-w-xl text-sm md:text-base leading-relaxed">We've identified engineering leaders who align with your skills, project goals, and shared technical interests.</p>
        </div>
        <div className="flex items-center gap-4 bg-white/5 p-4 rounded-3xl md:rounded-[32px] border border-white/10 w-fit">
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-blue-600 flex items-center justify-center text-white font-black">
            {matches.length}
          </div>
          <div className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest">Potential Syncs</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 px-4 md:px-0">
        {matches.map((mentor, index) => (
          <motion.div 
            key={mentor.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`group relative p-6 md:p-8 rounded-[32px] md:rounded-[48px] bg-white/5 border transition-all shadow-2xl overflow-hidden ${aiMatches[mentor.id] ? 'border-blue-500/30 bg-blue-600/5' : 'border-white/10 hover:bg-white/10'}`}
          >
            {/* Match Score Badge */}
            <div className="absolute top-6 right-6 flex flex-col items-end">
              <div className="text-xl md:text-3xl font-black text-blue-400 font-display">
                {aiMatches[mentor.id]?.confidenceScore || mentor.matchScore}%
              </div>
              <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest">
                {aiMatches[mentor.id] ? 'AI Integrity' : 'Sync'}
              </div>
            </div>

            <div className="relative z-10 flex flex-col gap-6 md:gap-8">
              <div className="flex items-center gap-4 md:gap-6">
                <div className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl md:rounded-[2rem] overflow-hidden border-2 md:border-4 bg-slate-800 shadow-xl group-hover:scale-105 transition-transform duration-500 flex-shrink-0 ${aiMatches[mentor.id] ? 'border-blue-400' : 'border-blue-500/20'}`}>
                  {mentor.photoURL ? (
                    <img src={mentor.photoURL} alt={mentor.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Users className="w-8 h-8 md:w-10 md:h-10 text-slate-600" />
                    </div>
                  )}
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl md:text-2xl font-bold text-white group-hover:text-blue-400 transition-colors truncate">{mentor.name}</h3>
                    {aiMatches[mentor.id] && <Sparkles className="w-4 h-4 text-blue-400 animate-pulse flex-shrink-0" />}
                  </div>
                  <p className="text-slate-400 font-medium text-xs md:text-sm truncate">{mentor.designation} <span className="text-blue-500/50 italic shrink-0">at</span> {mentor.company}</p>
                </div>
              </div>

              {aiMatches[mentor.id] ? (
                <div className="space-y-4 bg-blue-600/10 p-4 md:p-6 rounded-2xl md:rounded-[32px] border border-blue-500/20">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-2">
                      <Cpu className="w-3.5 h-3.5" /> Gemini Analysis Output:
                    </h4>
                    <span className="text-[8px] font-bold text-blue-500/50 uppercase tracking-widest italic">Personalized Match</span>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Growth Catalyst</p>
                      <div className="flex flex-wrap gap-2">
                        {aiMatches[mentor.id].complementaryExpertise.map((skill: string, i: number) => (
                          <span key={i} className="text-[10px] text-white flex items-center gap-1.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" /> {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Experience Overlap</p>
                      <p className="text-[10px] text-slate-300 italic">"{aiMatches[mentor.id].pairingSummary}"</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 md:space-y-4 bg-black/30 p-4 md:p-6 rounded-2xl md:rounded-[32px] border border-white/5">
                  <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5" /> Intelligence Output:
                  </h4>
                  <ul className="space-y-2">
                    {mentor.matchReasons.map((reason, i) => (
                      <li key={i} className="text-[10px] md:text-xs text-slate-300 flex items-start gap-2 md:gap-3 leading-relaxed">
                        <div className="w-1 h-1 md:w-1.5 md:h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 md:gap-2">
                {mentor.expertise.slice(0, 3).map((exp, i) => (
                  <span key={i} className="px-2 md:px-3 py-1 md:py-1.5 rounded-lg md:rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 text-[8px] md:text-[10px] font-bold uppercase tracking-wider">
                    {exp}
                  </span>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <div className="flex gap-2 flex-1">
                  {mentor.videoIntro && (
                    <button 
                      onClick={() => window.open(mentor.videoIntro, '_blank')}
                      className="flex-1 h-12 md:h-14 rounded-xl md:rounded-2xl bg-indigo-600/10 border border-indigo-600/20 text-indigo-400 text-[9px] md:text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2"
                    >
                      <Video className="w-4 h-4" /> Intro
                    </button>
                  )}
                  <button className="flex-1 h-12 md:h-14 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 text-white text-[9px] md:text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-2">
                    <Globe className="w-4 h-4 md:w-5 md:h-5" /> Showcase
                  </button>
                </div>
                <button 
                  onClick={() => setSelectedMentor(mentor)}
                  disabled={connectingId === mentor.id}
                  className="w-full sm:flex-[1.5] h-12 md:h-14 rounded-xl md:rounded-2xl bg-blue-600 text-white text-[9px] md:text-[10px] font-black uppercase tracking-widest hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <MessageSquare className="w-4 h-4" />
                  Connect Now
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
