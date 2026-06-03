import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Search, 
  Download, 
  X,
  CheckCircle2,
  Lock,
  Cpu,
  Shield,
  BookOpen,
  MessageSquare,
  GraduationCap,
  Clock,
  ExternalLink,
  ChevronRight,
  UserCheck,
  Ban,
  Loader2,
  Heart,
  Star,
  Zap
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { sendEmail } from '../services/emailService';
import { awardXP, XP_VALUES } from '../services/gamification';
import { Notification, NotificationType } from './Notification';

interface ConnectionRequest {
  id: string;
  studentId: string;
  studentEmail: string;
  mentorId: string;
  status: string;
  message?: string;
  requestedAt: any;
  adminStatus?: string;
  studentName?: string;
  type?: 'virtual' | 'phone' | 'inperson';
  phoneNumber?: string;
  bookingDate?: string;
  bookingTime?: string;
}

interface ProjectApplication {
  id: string;
  projectId: string;
  projectTitle: string;
  applicantId: string;
  applicantEmail: string;
  roleTitle: string;
  message: string;
  status: string;
  appliedAt: any;
}

export default function MentorDashboard({ user }: { user: any }) {
  const [showDataRequest, setShowDataRequest] = useState(false);
  const [activeView, setActiveView] = useState<'requests' | 'applications' | 'data'>('requests');
  const [dataRequestForm, setDataRequestForm] = useState({
    menteeType: 'All',
    specialization: '',
    rationale: ''
  });
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [loading, setLoading] = useState(true);
  const [connections, setConnections] = useState<ConnectionRequest[]>([]);
  const [applications, setApplications] = useState<ProjectApplication[]>([]);
  const [selectedMentee, setSelectedMentee] = useState<any | null>(null);
  const [feedbackForm, setFeedbackForm] = useState({
    rating: 5,
    comment: '',
    recommendation: ''
  });
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  useEffect(() => {
    if (!auth.currentUser) return;

    // Listen to connection requests
    const qConn = query(collection(db, 'connection_requests'), where('mentorId', '==', auth.currentUser.uid));
    const unsubConn = onSnapshot(qConn, (snap) => {
      setConnections(snap.docs.map(d => ({ id: d.id, ...d.data() } as ConnectionRequest)));
      setLoading(false);
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("MentorDashboard: Quota exceeded for connections.");
      } else {
        handleFirestoreError(err, OperationType.GET, 'connection_requests');
      }
      setLoading(false);
    });

    // Listen to project applications (where current mentor is the creator)
    const qApp = query(collection(db, 'project_applications'), where('creatorId', '==', auth.currentUser.uid));
    const unsubApp = onSnapshot(qApp, (snap) => {
      setApplications(snap.docs.map(d => ({ id: d.id, ...d.data() } as ProjectApplication)));
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("MentorDashboard: Quota exceeded for applications.");
      } else {
        handleFirestoreError(err, OperationType.GET, 'project_applications');
      }
    });

    return () => {
      unsubConn();
      unsubApp();
    };
  }, []);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentee) return;
    setSubmittingFeedback(true);
    try {
      await addDoc(collection(db, 'mentor_feedback'), {
        mentorId: auth.currentUser?.uid,
        mentorEmail: auth.currentUser?.email,
        studentId: selectedMentee.studentId,
        studentEmail: selectedMentee.studentEmail,
        ...feedbackForm,
        createdAt: serverTimestamp()
      });

      // Award XP to student
      await awardXP(selectedMentee.studentId, XP_VALUES.FEEDBACK_RECEIVED, 'Received Outstanding Mentor Feedback');

      // Send Email to Student
      await sendEmail(
        selectedMentee.studentEmail,
        '🌟 Strategic Feedback Received From Your Mentor!',
        `
        <div style="font-family: sans-serif; max-width: 600px; padding: 20px; border: 2px solid #3b82f6; border-radius: 24px;">
          <h2 style="color: #3b82f6;">BridgeLyn Achievement Unlocked</h2>
          <p>Hello,</p>
          <p>Your mentor has just logged strategic feedback for your latest sync.</p>
          <div style="background: #f8fafc; padding: 15px; border-radius: 12px; margin: 20px 0;">
            <p><strong>Rating:</strong> ${feedbackForm.rating}/5 ⭐</p>
            <p><strong>Feedback:</strong> "${feedbackForm.comment}"</p>
            <p><strong>Next Steps:</strong> ${feedbackForm.recommendation}</p>
          </div>
          <p><strong>Account Update:</strong> +${XP_VALUES.FEEDBACK_RECEIVED} XP Awarded to your profile.</p>
          <p style="font-size: 12px; color: #64748b;">Keep building. Keep bridging.</p>
        </div>
        `
      );

      setNotification({ message: 'Request submitted successfully', type: 'success' });
      setSelectedMentee(null);
      setFeedbackForm({ rating: 5, comment: '', recommendation: '' });
    } catch (err) {
      console.error(err);
      setNotification({ message: 'Request in queue', type: 'error' });
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleUpdateStatus = async (collectionName: string, id: string, status: string) => {
    try {
      await updateDoc(doc(db, collectionName, id), { status });
      setNotification({ message: 'Request submitted successfully', type: 'success' });
    } catch (err) {
      setNotification({ message: 'Request in queue', type: 'error' });
      handleFirestoreError(err, OperationType.UPDATE, collectionName);
    }
  };

  const handleMenteeDataRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRequest(true);
    try {
      await addDoc(collection(db, 'bulk_data_requests'), {
        requesterId: user.uid,
        requesterEmail: user.email,
        requesterRole: 'mentor',
        ...dataRequestForm,
        status: 'pending',
        timestamp: serverTimestamp()
      });

      await sendEmail(
        'vuegenixtech@gmail.com',
        `MENTOR TALENT DATA REQUEST: ${user.email}`,
        `
        <div style="font-family: sans-serif; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; background: #ffffff;">
          <h2 style="color: #0f172a; margin-top: 0; font-size: 24px;">Mentor Data Request</h2>
          <p style="color: #475569;">Mentor ${user.email} is requesting talent data insights.</p>
          <ul style="color: #1e293b; font-weight: bold;">
            <li>Mentee Type: ${dataRequestForm.menteeType}</li>
            <li>Specialization: ${dataRequestForm.specialization}</li>
          </ul>
          <p style="color: #64748b; font-style: italic;">" ${dataRequestForm.rationale} "</p>
          <div style="margin-top: 32px;">
            <a href="${window.location.origin}/admin" style="background: #0ea5e9; color: white; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">Review in Admin Panel</a>
          </div>
        </div>
        `
      );

      setNotification({ message: 'Request submitted successfully', type: 'success' });
      setShowDataRequest(false);
    } catch (err) { 
      setNotification({ message: 'Request in queue', type: 'error' });
      console.error(err); 
    }
    finally { setSubmittingRequest(false); }
  };

  return (
    <div className="space-y-10">
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>
      <div className="relative p-12 rounded-[50px] bg-gradient-to-br from-blue-900 to-indigo-950 overflow-hidden shadow-2xl border border-white/5">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-[10px] font-black uppercase tracking-widest backdrop-blur-md">
              <Shield className="w-4 h-4 text-blue-300" /> Mentor Authority Console
            </div>
            <h2 className="text-5xl font-bold text-white font-display tracking-tight">Guidance <span className="text-blue-400">Environment</span></h2>
            <p className="text-slate-400 max-w-lg font-medium">Manage your mentees, review project submissions, and request talent data for specialized cohorts.</p>
          </div>
          
          <div className="flex gap-4">
            <button 
              onClick={() => setShowDataRequest(true)}
              className="px-8 py-4 rounded-3xl bg-blue-600 text-white text-xs font-black uppercase tracking-widest hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 flex items-center gap-2"
            >
              <Download className="w-5 h-5" /> Request Talent Data
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          { label: 'Connection Requests', value: connections.filter(c => c.status === 'pending').length, icon: Users, color: 'text-blue-400' },
          { label: 'Project Applications', value: applications.filter(a => a.status === 'pending').length, icon: BookOpen, color: 'text-emerald-400' },
          { label: 'Verified Status', value: 'Active', icon: UserCheck, color: 'text-indigo-400' }
        ].map((stat, i) => (
          <div key={i} className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl">
             <div className="flex items-center gap-4 mb-4">
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                   <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{stat.label}</span>
             </div>
             <div className="text-4xl font-bold text-white">{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="space-y-6">
        <div className="flex gap-4 p-2 rounded-3xl bg-white/5 border border-white/10 w-fit">
          <button 
            onClick={() => setActiveView('requests')}
            className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'requests' ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/20' : 'text-slate-500 hover:text-white'}`}
          >
            Connection Requests
          </button>
          <button 
            onClick={() => setActiveView('applications')}
            className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'applications' ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/20' : 'text-slate-500 hover:text-white'}`}
          >
            Project Applications
          </button>
        </div>

        <div className="bg-white/5 rounded-[40px] border border-white/10 overflow-hidden backdrop-blur-xl">
          {loading ? (
            <div className="py-24 flex flex-col items-center gap-4">
              <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
              <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Synchronizing Terminal...</p>
            </div>
          ) : activeView === 'requests' ? (
            <div className="divide-y divide-white/5">
              {(() => {
                const activeRequests = connections.filter(c => c.adminStatus === 'approved' || c.adminStatus === 'assigned' || !c.adminStatus);
                if (activeRequests.length === 0) {
                  return (
                    <div className="py-24 text-center space-y-4">
                      <Users className="w-12 h-12 text-slate-700 mx-auto" />
                      <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">No approved connection requests detected.</p>
                    </div>
                  );
                }
                return activeRequests.map(conn => (
                  <div key={conn.id} className="p-8 group hover:bg-white/5 transition-all flex items-center justify-between">
                      <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-6">
                          <div className="w-16 h-16 rounded-2xl bg-blue-600/10 border border-blue-600/20 flex items-center justify-center text-blue-400 font-bold text-2xl font-display">
                            {conn.studentEmail?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h4 className="text-lg font-bold text-white mb-1">{conn.studentName || conn.studentEmail}</h4>
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="text-[9px] font-black tracking-widest text-slate-300 uppercase bg-white/5 border border-white/5 px-2.5 py-1 rounded-xl">
                                {conn.type === 'virtual' ? '🎥 Virtual' : conn.type === 'phone' ? '📞 Phone' : '📍 In-Person'}
                              </span>
                              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                <Clock className="w-3 h-3" /> Requested {conn.requestedAt?.toDate().toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </div>
                        {conn.type === 'phone' && conn.phoneNumber && (
                          <div className="ml-22 p-3 bg-white/5 border border-white/5 rounded-xl text-xs text-blue-400 font-mono">
                            ☎️ Connection Number: {conn.phoneNumber}
                          </div>
                        )}
                        {conn.type === 'inperson' && conn.bookingDate && (
                          <div className="ml-22 p-3 bg-white/5 border border-white/5 rounded-xl text-xs text-amber-500 font-mono">
                            📅 Requested Schedule: {conn.bookingDate} at {conn.bookingTime} <span className="text-[10px] text-zinc-500">(Calendar Blocked)</span>
                          </div>
                        )}
                        {conn.message && (
                          <div className="ml-22 p-4 rounded-2xl bg-black/40 border border-white/5 max-w-xl">
                            <p className="text-xs text-slate-400 italic">"{conn.message}"</p>
                          </div>
                        )}
                      </div>
                    <div className="flex items-center gap-4 border-l border-white/5 pl-6">
                      {conn.status === 'pending' ? (
                        <>
                          <button 
                            onClick={() => handleUpdateStatus('connection_requests', conn.id, 'rejected')}
                            className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition-all"
                          >
                            <Ban className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => handleUpdateStatus('connection_requests', conn.id, 'approved')}
                            className="px-8 py-4 rounded-2xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 flex items-center gap-2"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Approve Contact
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-3">
                          <span className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border ${conn.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-500/10 text-slate-500 border-slate-500/20'}`}>
                            {conn.status}
                          </span>
                          {conn.status === 'approved' && (
                            <button 
                              onClick={() => setSelectedMentee(conn)}
                              className="px-6 py-2 rounded-full bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2"
                            >
                              <MessageSquare className="w-3 h-3" /> Give Feedback
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ));
              })()}
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {applications.map(app => (
                <div key={app.id} className="p-8 group hover:bg-white/5 transition-all flex items-start justify-between">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <BookOpen className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-lg font-bold text-white mb-0.5">{app.projectTitle}</h4>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Applicant: {app.applicantEmail}</p>
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-black/40 border border-white/5 max-w-xl">
                      <div className="text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1">Applying for: {app.roleTitle}</div>
                      <p className="text-xs text-slate-400 italic">"{app.message}"</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {app.status === 'pending' ? (
                      <>
                        <button 
                          onClick={() => handleUpdateStatus('project_applications', app.id, 'rejected')}
                          className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition-all"
                        >
                          <Ban className="w-5 h-5" />
                        </button>
                        <button 
                          onClick={() => handleUpdateStatus('project_applications', app.id, 'approved')}
                          className="px-8 py-4 rounded-2xl bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500 transition-all shadow-xl shadow-emerald-600/20 flex items-center gap-2"
                        >
                          <UserCheck className="w-4 h-4" /> Recruited
                        </button>
                      </>
                    ) : (
                      <span className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border ${app.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-500/10 text-slate-500 border-slate-500/20'}`}>
                        {app.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {applications.length === 0 && (
                <div className="py-24 text-center space-y-4">
                  <BookOpen className="w-12 h-12 text-slate-700 mx-auto" />
                  <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">No project applications found.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedMentee && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMentee(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-slate-900 border border-white/10 rounded-[40px] p-10 overflow-hidden shadow-2xl"
            >
               <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/10 blur-[100px] pointer-events-none" />
               
               <button 
                 onClick={() => setSelectedMentee(null)}
                 className="absolute top-8 right-8 p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 hover:text-white transition-all"
               >
                 <X className="w-5 h-5" />
               </button>

               <div className="space-y-8 relative z-10">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-black uppercase tracking-widest">
                      <Zap className="w-3 h-3" /> Mentee Sync Report
                    </div>
                    <h3 className="text-3xl font-bold text-white tracking-tight">Constructive Feedback</h3>
                    <p className="text-slate-400 text-sm">Provide strategic guidance for {selectedMentee.studentEmail}. Your feedback awards them 450 XP.</p>
                  </div>

                  <form onSubmit={handleSubmitFeedback} className="space-y-6">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Performance Rating</label>
                      <div className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl border border-white/10">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackForm(prev => ({ ...prev, rating: star }))}
                            className="focus:outline-none transition-transform active:scale-95"
                          >
                            <Star 
                              className={`w-8 h-8 ${feedbackForm.rating >= star ? 'text-yellow-400 fill-yellow-400' : 'text-slate-700'}`} 
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Observations & Feedback</label>
                      <textarea 
                        required
                        placeholder="What insights did you gather during the sync? Where can they improve?"
                        className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all h-28 resize-none"
                        value={feedbackForm.comment}
                        onChange={(e) => setFeedbackForm(prev => ({ ...prev, comment: e.target.value }))}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Strategic Recommendations</label>
                      <textarea 
                        required
                        placeholder="Actionable steps for the next 30 days..."
                        className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all h-24 resize-none"
                        value={feedbackForm.recommendation}
                        onChange={(e) => setFeedbackForm(prev => ({ ...prev, recommendation: e.target.value }))}
                      />
                    </div>

                    <button 
                      type="submit"
                      disabled={submittingFeedback}
                      className="w-full py-5 rounded-[40px] bg-indigo-600 text-white font-black uppercase tracking-widest hover:bg-indigo-500 transition-all flex items-center justify-center gap-3 shadow-xl shadow-indigo-600/30 disabled:opacity-50"
                    >
                      {submittingFeedback ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Log Strategic Feedback <CheckCircle2 className="w-4 h-4" /></>}
                    </button>
                  </form>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDataRequest && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDataRequest(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className="relative w-full max-w-2xl bg-[#0f172a] border border-white/10 rounded-[40px] p-10 overflow-hidden shadow-2xl"
            >
              {/* ... existing data request modal ... */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 blur-[100px] pointer-events-none" />
              
              <button 
                onClick={() => setShowDataRequest(false)}
                className="absolute top-8 right-8 p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 hover:text-white transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-8 relative z-10">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest">
                    <Shield className="w-3 h-3" /> Mentor Governance
                  </div>
                  <h3 className="text-3xl font-bold text-white tracking-tight">Request Specialized Mentee Data</h3>
                  <p className="text-slate-400 text-sm">Specify the types of students you are looking to mentor or analyze. Our team will prepare a dossier of verified talent aligned with your expertise.</p>
                </div>

                <form onSubmit={handleMenteeDataRequest} className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Mentee Persona Preference</label>
                    <select 
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all appearance-none cursor-pointer"
                      value={dataRequestForm.menteeType}
                      onChange={(e) => setDataRequestForm(prev => ({ ...prev, menteeType: e.target.value }))}
                    >
                      <option value="All">All Students</option>
                      <option value="Freshers">Undergraduate Researchers</option>
                      <option value="FinalYear">Placement Ready (Final Year)</option>
                      <option value="Advanced">Niche Domain Specialists</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Domain of Interest</label>
                    <input 
                      type="text"
                      placeholder="e.g. AI Ethics, VLSI Design, Quant Finance..."
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      value={dataRequestForm.specialization}
                      onChange={(e) => setDataRequestForm(prev => ({ ...prev, specialization: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Purpose of Request</label>
                    <textarea 
                      placeholder="e.g. To select mentees for the advanced research cohort..."
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all h-24 resize-none"
                      value={dataRequestForm.rationale}
                      onChange={(e) => setDataRequestForm(prev => ({ ...prev, rationale: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="pt-4">
                    <button 
                      type="submit"
                      disabled={submittingRequest}
                      className="w-full py-5 rounded-[40px] bg-blue-600 text-white font-black uppercase tracking-widest hover:bg-blue-500 transition-all flex items-center justify-center gap-3 shadow-xl shadow-blue-600/30 disabled:opacity-50"
                    >
                      {submittingRequest ? <Cpu className="w-5 h-5 animate-spin" /> : <>Dispatched Data Requirement <CheckCircle2 className="w-4 h-4 text-blue-200" /></>}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
