import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { collection, setDoc, doc, getDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp, query, where, orderBy, addDoc, getDocs, limit } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType, signInWithGoogleForSheets } from '../firebase';
import { exportCollectionToSheets } from '../lib/sheets';
import { 
  Users,
  User as UserIcon,
  ShieldCheck, 
  Lock, 
  LogIn, 
  ShieldAlert,
  ArrowLeft,
  Settings,
  Bell,
  Inbox,
  Loader2,
  UserCheck,
  MessageSquare,
  CheckCircle2,
  Trash2,
  Clock,
  Mail,
  AlertCircle,
  Trophy,
  Newspaper,
  Briefcase,
  GraduationCap,
  ExternalLink,
  Search,
  Camera,
  Image as ImageIcon,
  Upload,
  X,
  Sparkles,
  Calendar,
  MapPin,
  Phone,
  Ban,
  Check,
  Network,
  Video,
  Zap,
  FileUp
} from 'lucide-react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { Notification, NotificationType } from './Notification';
import { sendEmail } from '../services/emailService';
import { analyzeCandidate } from '../services/aiService';
import AdminPortal from './AdminPortal';
import ProfileForm from './ProfileForm';

export default function SuperAdminPortal() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'notifications' | 'system' | 'admin-team' | 'mentor-approval' | 'recruiter-approval' | 'achievements' | 'students' | 'mentors' | 'recruiters' | 'student-apps' | 'mentor-network' | 'authorizations' | 'attendance'>('mentors');
  const [authSubTab, setAuthSubTab] = useState<'mentor' | 'recruiter' | 'student'>('student');
  const [filterMode, setFilterMode] = useState<'pending' | 'all'>('all');
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [authorizedAdmins, setAuthorizedAdmins] = useState<any[]>([]);
  const [authorizedMentors, setAuthorizedMentors] = useState<any[]>([]);
  const [authorizedRecruiters, setAuthorizedRecruiters] = useState<any[]>([]);
  const [authorizedStudents, setAuthorizedStudents] = useState<any[]>([]);
  const [mentors, setMentors] = useState<any[]>([]);
  const [allMentors, setAllMentors] = useState<any[]>([]);
  const [connectionRequests, setConnectionRequests] = useState<any[]>([]);
  const [mentorNetworkSubTab, setMentorNetworkSubTab] = useState<'roster' | 'student-requests'>('roster');
  const [selectedRoutingMentor, setSelectedRoutingMentor] = useState<Record<string, string>>({}); // requestId -> selected mentor id
  const [achievements, setAchievements] = useState<any[]>([]);
  const [mentorApps, setMentorApps] = useState<any[]>([]);
  const [recruiterApps, setRecruiterApps] = useState<any[]>([]);
  const [studentApps, setStudentApps] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [signupStats, setSignupStats] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [gamificationData, setGamificationData] = useState<Record<string, any>>({});
  const [searchQuery, setSearchQuery] = useState('');

  const handleAdminRouteMatch = async (requestId: string, chosenMentorId: string, action: 'approve' | 'reject') => {
    if (!chosenMentorId && action === 'approve') {
       alert('Please select a mentor to route this request to.');
       return;
    }
    
    try {
      const dbRef = doc(db, 'connection_requests', requestId);
      
      if (action === 'reject') {
        await updateDoc(dbRef, {
          adminStatus: 'rejected',
          status: 'rejected'
        });
      } else {
        // Find mentor details either from verified profiles list or general users list
        const selectedM = mentors.find(m => m.id === chosenMentorId) || allMentors.find(m => m.id === chosenMentorId);
        const mentorName = selectedM?.name || selectedM?.displayName || selectedM?.email || 'Assigned Mentor';
        
        await updateDoc(dbRef, {
          mentorId: chosenMentorId,
          mentorName: mentorName,
          adminStatus: 'approved',
          status: 'pending' // Ready for that mentor
        });
        
        // Notification to newly routed Mentor
        await addDoc(collection(db, 'system_notifications'), {
          title: 'Direct Super Admin Assignment',
          message: `Super Admin routed a client connectivity invitation to your queue.`,
          type: 'mentor_request',
          mentorId: chosenMentorId,
          createdAt: serverTimestamp(),
          read: false
        });
      }
    } catch (err) {
      console.error("Failed to route connection request:", err);
      alert("Error occurred routing the request.");
    }
  };
  const [isMentorModalOpen, setIsMentorModalOpen] = useState(false);
  const [isAchievementModalOpen, setIsAchievementModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<any>(null); // For viewing full details
  const [editingMentor, setEditingMentor] = useState<any>(null);
  const [editingAchievement, setEditingAchievement] = useState<any>(null);
  const [mentorFormData, setMentorFormData] = useState({
    name: '',
    title: '',
    description: '',
    image: '',
    linkedin: '',
    company: '',
    email: '',
    rank: 0
  });
  const [achievementFormData, setAchievementFormData] = useState({
    title: '',
    author: '',
    field: '',
    content: '',
    image: '',
    link: ''
  });
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newMentorEmail, setNewMentorEmail] = useState('');
  const [newRecruiterEmail, setNewRecruiterEmail] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [isAdminAdding, setIsAdminAdding] = useState(false);
  const [uiNotification, setUiNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  const [sheetsToken, setSheetsToken] = useState<string | null>(null);
  const [isExportingSheets, setIsExportingSheets] = useState(false);
  const [sheetsHistory, setSheetsHistory] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);

  const handleExcelExport = () => {
    try {
      let title = `Bridgelyn - ${activeTab}`;
      let headers: string[] = [];
      let rows: any[][] = [];

      if (activeTab === 'students') {
        title = `Bridgelyn - Student Matrix`;
        headers = ['Name', 'Email', 'College', 'Level', 'XP Points', 'Download Timestamp'];
        rows = students.map(s => {
          const gData = gamificationData[s.uid || s.id] || { xp: 0, level: 1 };
          return [
            s.displayName || 'Anonymous',
            s.email || '',
            s.collegeName || s.college || 'N/A',
            `Level ${gData.level}`,
            gData.xp,
            new Date().toISOString()
          ];
        });
      } else if (activeTab === 'mentors') {
        title = `Bridgelyn - Mentor Directory`;
        headers = ['Name', 'Title', 'Company', 'Email', 'LinkedIn', 'Rank', 'Download Timestamp'];
        rows = mentors.map(m => [
          m.name || '',
          m.title || '',
          m.company || '',
          m.email || '',
          m.linkedin || '',
          m.rank || '0',
          new Date().toISOString()
        ]);
      } else if (activeTab === 'recruiters') {
        title = `Bridgelyn - Recruiter Database`;
        headers = ['Name', 'Email', 'Has Portal Access', 'Download Timestamp'];
        rows = recruiters.map(r => [
          r.displayName || 'Anonymous',
          r.email || '',
          r.role === 'recruiter' ? 'Yes' : 'No',
          new Date().toISOString()
        ]);
      } else if (activeTab === 'student-apps') {
        title = `Bridgelyn - Student Applications`;
        headers = ['Candidate Name', 'Email', 'College', 'Applied Role', 'AI Agent Score', 'Status', 'Download Timestamp'];
        rows = studentApps.map(app => [
          app.name || '',
          app.email || '',
          app.college || 'N/A',
          app.role || 'Scholar',
          app.score || 'N/A',
          app.status || 'pending',
          new Date().toISOString()
        ]);
      } else if (activeTab === 'recruiter-approval') {
        title = `Bridgelyn - Recruiter Access Requests`;
        headers = ['Full Name', 'Official Email', 'Phone', 'Company Name', 'Designation', 'Status', 'Download Timestamp'];
        rows = recruiterApps.map(app => [
          app.fullName || app.name || '',
          app.officialEmail || app.email || '',
          app.phone || 'N/A',
          app.companyName || app.company || 'N/A',
          app.designation || 'N/A',
          app.status || 'pending',
          new Date().toISOString()
        ]);
      } else if (activeTab === 'mentor-approval') {
        title = `Bridgelyn - Mentor Onboarding Requests`;
        headers = ['Name', 'Email', 'LinkedIn', 'Experience Description', 'Status', 'Download Timestamp'];
        rows = mentorApps.map(app => [
          app.name || '',
          app.experience || '',
          app.linkedin || '',
          app.experience || '',
          app.status || 'pending',
          new Date().toISOString()
        ]);
      } else if (activeTab === 'mentor-network') {
        title = `Bridgelyn - Professional Mentor Matches`;
        headers = ['Mentor Email', 'Mentee Email', 'Matched Status', 'Download Timestamp'];
        rows = allMentors.map(m => [
          m.name || '',
          m.email || '',
          'Active Network Record',
          new Date().toISOString()
        ]);
      } else if (activeTab === 'attendance') {
        title = `Bridgelyn - User Attendance Login Logs`;
        headers = ['Email Address', 'Captured Designation', 'Full Name', 'Session Entry Time', 'Session Exit Time', 'Session Status', 'Download Timestamp'];
        rows = attendanceRecords.map(rec => [
          rec.email || 'N/A',
          (rec.role || 'student').toUpperCase(),
          rec.displayName || 'Anonymous',
          rec.entryTime ? new Date(rec.entryTime).toLocaleString() : 'N/A',
          rec.exitTime ? new Date(rec.exitTime).toLocaleString() : 'N/A',
          rec.exitTime ? 'Disconnected (Timed Out / Logged out)' : 'Active (Direct Access)',
          new Date().toISOString()
        ]);
      } else {
        title = `Bridgelyn - Export`;
        headers = ['Export Timestamp', 'Tab'];
        rows = [[new Date().toISOString(), activeTab]];
      }

      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, activeTab || "DataExport");
      
      const colWidths = headers.map(() => ({ wch: 25 }));
      ws['!cols'] = colWidths;

      XLSX.writeFile(wb, `${title.replace(/\s+/g, '_')}_${Date.now()}.xlsx`);
      setUiNotification({ message: 'Excel workbook downloaded successfully!', type: 'success' });
    } catch (err: any) {
      console.error(err);
      setUiNotification({ message: `Excel export failed: ${err.message}`, type: 'error' });
    }
  };

  const handleSheetsExport = async () => {
    let token = sheetsToken;
    try {
      if (!token) {
        token = await signInWithGoogleForSheets();
        setSheetsToken(token);
      }

      setIsExportingSheets(true);
      setUiNotification({ message: 'Initializing Google Sheet...', type: 'success' });

      let title = `Bridgelyn - ${activeTab}`;
      let headers: string[] = [];
      let rows: any[][] = [];

      const currentIsoTime = new Date().toISOString();

      if (activeTab === 'students') {
        title = `Bridgelyn - Student Matrix (${new Date().toLocaleDateString()})`;
        headers = ['Name', 'Email', 'College', 'Level', 'XP Points', 'Sync Timestamp'];
        rows = students.map(s => {
          const gData = gamificationData[s.uid || s.id] || { xp: 0, level: 1 };
          return [
            s.displayName || 'Anonymous',
            s.email || '',
            s.collegeName || s.college || 'N/A',
            `Level ${gData.level}`,
            gData.xp,
            currentIsoTime
          ];
        });
      } else if (activeTab === 'mentors') {
        title = `Bridgelyn - Mentor Directory (${new Date().toLocaleDateString()})`;
        headers = ['Name', 'Title', 'Company', 'Email', 'LinkedIn', 'Rank', 'Sync Timestamp'];
        rows = mentors.map(m => [
          m.name || '',
          m.title || '',
          m.company || '',
          m.email || '',
          m.linkedin || '',
          m.rank || '0',
          currentIsoTime
        ]);
      } else if (activeTab === 'recruiters') {
        title = `Bridgelyn - Recruiter Database (${new Date().toLocaleDateString()})`;
        headers = ['Name', 'Email', 'Has Portal Access', 'Sync Timestamp'];
        rows = recruiters.map(r => [
          r.displayName || 'Anonymous',
          r.email || '',
          r.role === 'recruiter' ? 'Yes' : 'No',
          currentIsoTime
        ]);
      } else if (activeTab === 'student-apps') {
        title = `Bridgelyn - Student Applications (${new Date().toLocaleDateString()})`;
        headers = ['Candidate Name', 'Email', 'College', 'Applied Role', 'AI Agent Score', 'Status', 'Sync Timestamp'];
        rows = studentApps.map(app => [
          app.name || '',
          app.email || '',
          app.college || 'N/A',
          app.role || 'Scholar',
          app.score || 'N/A',
          app.status || 'pending',
          currentIsoTime
        ]);
      } else if (activeTab === 'recruiter-approval') {
        title = `Bridgelyn - Recruiter Access Requests (${new Date().toLocaleDateString()})`;
        headers = ['Full Name', 'Official Email', 'Phone', 'Company Name', 'Designation', 'Status', 'Sync Timestamp'];
        rows = recruiterApps.map(app => [
          app.fullName || app.name || '',
          app.officialEmail || app.email || '',
          app.phone || 'N/A',
          app.companyName || app.company || 'N/A',
          app.designation || 'N/A',
          app.status || 'pending',
          currentIsoTime
        ]);
      } else if (activeTab === 'mentor-approval') {
        title = `Bridgelyn - Mentor Onboarding Requests (${new Date().toLocaleDateString()})`;
        headers = ['Name', 'Email', 'LinkedIn', 'Experience Description', 'Status', 'Sync Timestamp'];
        rows = mentorApps.map(app => [
          app.name || '',
          app.experience || '', // Fallback, sometimes description/exp is stored
          app.linkedin || '',
          app.experience || '',
          app.status || 'pending',
          currentIsoTime
        ]);
      } else if (activeTab === 'mentor-network') {
        title = `Bridgelyn - Professional Mentor Matches (${new Date().toLocaleDateString()})`;
        headers = ['Mentor Email', 'Mentee Email', 'Matched Status', 'Sync Timestamp'];
        rows = allMentors.map(m => [
          m.name || '',
          m.email || '',
          'Active Network Record',
          currentIsoTime
        ]);
      } else if (activeTab === 'attendance') {
        title = `Bridgelyn - User Login Attendance Logs (${new Date().toLocaleDateString()})`;
        headers = ['Email Address', 'Captured Designation', 'Full Name', 'Session Entry Time', 'Session Exit Time', 'Session Status', 'Sync Timestamp'];
        rows = attendanceRecords.map(rec => [
          rec.email || 'N/A',
          (rec.role || 'student').toUpperCase(),
          rec.displayName || 'Anonymous',
          rec.entryTime ? new Date(rec.entryTime).toLocaleString() : 'N/A',
          rec.exitTime ? new Date(rec.exitTime).toLocaleString() : 'N/A',
          rec.exitTime ? 'Disconnected (Timed Out / Logged out)' : 'Active (Direct Access)',
          currentIsoTime
        ]);
      } else {
        title = `Bridgelyn - Export (${new Date().toLocaleDateString()})`;
        headers = ['Export Timestamp', 'Tab'];
        rows = [[currentIsoTime, activeTab]];
      }

      const sheetUrl = await exportCollectionToSheets(token, title, headers, rows);

      // Save metadata trace to sheets_history Firestore metadata collection standard layout
      try {
        await addDoc(collection(db, 'sheets_history'), {
          title: title,
          url: sheetUrl,
          tab: activeTab,
          generatedBy: auth.currentUser?.email || 'Admin',
          timestamp: currentIsoTime
        });
      } catch (dbErr) {
        console.error("Non-blocking Sheets History DB save error:", dbErr);
      }

      setUiNotification({ message: 'Successfully exported to Google Sheets!', type: 'success' });
      
      setTimeout(() => {
        window.open(sheetUrl, '_blank');
      }, 1000);

    } catch (err: any) {
      console.error("Sheets export failed:", err);
      setUiNotification({ message: `Export failed: ${err.message}`, type: 'error' });
    } finally {
      setIsExportingSheets(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'mentor' | 'achievement') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 500 * 1024) {
      setUiNotification({ message: 'Image too large. Please use a file under 500KB.', type: 'error' });
      return;
    }

    try {
      const base64 = await fileToBase64(file);
      if (type === 'mentor') {
        setMentorFormData({ ...mentorFormData, image: base64 });
      } else {
        setAchievementFormData({ ...achievementFormData, image: base64 });
      }
    } catch (err) {
      console.error("File conversion failed:", err);
      setUiNotification({ message: 'Failed to process image.', type: 'error' });
    }
  };

  // Secret password - in production this should be managed via Firebase Auth roles
  // but fulfilling the "username password kind" request for the demo
  const ADMIN_PASSWORD = "BridgelynSuperAdmin2024"; 

  // Auto-login for hardcoded and whitelisted admins
  React.useEffect(() => {
    const checkAuthStatus = async () => {
      if (auth.currentUser?.email) {
        const email = auth.currentUser.email.toLowerCase();
        
        // 1. Check Hardcoded
        const isHardcoded = [
          'jeriljoyjoseph2000@gmail.com',
          'adminbridgelyn@gmail.com',
          'vuegenixtech@gmail.com'
        ].includes(email);

        if (isHardcoded) {
          setIsAuthenticated(true);
          // Ensure they have the correct role in Firestore
          try {
            const userDoc = await getDoc(doc(db, 'users', auth.currentUser!.uid));
            if (!userDoc.exists() || userDoc.data().role !== 'super_admin') {
              await setDoc(doc(db, 'users', auth.currentUser!.uid), {
                uid: auth.currentUser!.uid,
                email: email,
                role: 'super_admin',
                isAdmin: true,
                isAuthorized: true,
                updatedAt: serverTimestamp(),
                createdAt: userDoc.exists() ? userDoc.data().createdAt : serverTimestamp()
              }, { merge: true });
            }
          } catch (err) {
            console.error("Auto-promotion failed:", err);
          }
          return;
        }

        // 2. Check Whitelist
        try {
          const authDoc = await getDoc(doc(db, 'authorized_admins', email));
          if (authDoc.exists()) {
            setIsAuthenticated(true);
          }
        } catch (err) {
          console.error("Auth whitelist check failed:", err);
        }
      }
    };
    checkAuthStatus();
  }, [auth.currentUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setError('');
      
      // Auto-promote to super_admin in Firestore if possible
      if (auth.currentUser) {
        try {
          const isHardcoded = [
            'jeriljoyjoseph2000@gmail.com', 
            'adminbridgelyn@gmail.com',
            'vuegenixtech@gmail.com'
          ].includes(auth.currentUser.email?.toLowerCase() || '');

          if (isHardcoded) {
            await updateDoc(doc(db, 'users', auth.currentUser.uid), {
              role: 'super_admin',
              isAuthorized: true,
              isAdmin: true
            });
          }
        } catch (err) {
          console.error("Auto-promotion failed:", err);
        }
      }
    } else {
      setError('Invalid Access Token. Intervention blocked.');
    }
  };

    // Data fetching optimization: Tab-specific Real-time Listeners
    React.useEffect(() => {
      if (!isAuthenticated) return;
      
      const unsubs: (() => void)[] = [];

      // Essential listeners for real-time status in admin dashboard - Limited to 50 most recent
      const notificationsQuery = query(
        collection(db, 'system_notifications'), 
        orderBy('createdAt', 'desc'), 
        limit(50)
      );
      
      unsubs.push(onSnapshot(notificationsQuery, (snap) => {
        const newNotifications = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        
        snap.docChanges().forEach(change => {
          if (change.type === 'added') {
            const data = change.doc.data();
            const isRecent = data.createdAt && (Date.now() / 1000 - data.createdAt.seconds < 30);
            if (isRecent && !data.read) {
              setUiNotification({ 
                message: `NEW REQUEST: ${data.title || 'Inquiry'} - ${data.message}`, 
                type: 'info' 
              });
            }
          }
        });
        setNotifications(newNotifications);
      }, (err) => {
        if (!err.message.toLowerCase().includes('quota') && !err.message.toLowerCase().includes('resource')) {
          handleFirestoreError(err, OperationType.GET, 'system_notifications');
        }
      }));

      // Authorization tab listeners - limited to prevent massive payload
      if (activeTab === 'authorizations' || activeTab === 'mentor-approval' || activeTab === 'recruiter-approval') {
        unsubs.push(onSnapshot(query(collection(db, 'authorized_mentors'), limit(200)), (snap) => {
          setAuthorizedMentors(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }));
        unsubs.push(onSnapshot(query(collection(db, 'authorized_recruiters'), limit(200)), (snap) => {
          setAuthorizedRecruiters(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }));
        unsubs.push(onSnapshot(query(collection(db, 'authorized_students'), limit(500)), (snap) => {
          setAuthorizedStudents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }));
      }

      // Tab-specific data loading with limits
      if (activeTab === 'admin-team') {
        unsubs.push(onSnapshot(collection(db, 'authorized_admins'), (snap) => {
          setAuthorizedAdmins(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }, (err) => {
          console.error("Admin team listener error:", err);
          handleFirestoreError(err, OperationType.GET, 'authorized_admins');
        }));
      }

      if (activeTab === 'mentor-approval') {
        const q = query(collection(db, 'mentor_applications'), orderBy('submittedAt', 'desc'), limit(100));
        unsubs.push(onSnapshot(q, (snap) => {
          setMentorApps(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }));
      }

      if (activeTab === 'recruiter-approval') {
        const q = query(collection(db, 'recruiter_applications'), orderBy('submittedAt', 'desc'), limit(100));
        unsubs.push(onSnapshot(q, (snap) => {
          setRecruiterApps(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }));
      }

      if (activeTab === 'student-apps') {
        const q = query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(200));
        unsubs.push(onSnapshot(q, (snap) => {
          setStudentApps(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }));
      }

      if (activeTab === 'achievements') {
        unsubs.push(onSnapshot(query(collection(db, 'manual_achievements'), limit(100)), (snap) => {
          setAchievements(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }));
      }

      if (['students', 'mentors', 'recruiters'].includes(activeTab)) {
        // Limit total users fetch to save quota, filter by role
        const q = query(collection(db, 'users'), limit(300));
        unsubs.push(onSnapshot(q, (snap) => {
          const allUsers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          setStudents(allUsers.filter((u: any) => u.role === 'student'));
          setAllMentors(allUsers.filter((u: any) => u.role === 'mentor'));
          setRecruiters(allUsers.filter((u: any) => u.role === 'recruiter'));
        }));
      }

      if (activeTab === 'mentor-network' || activeTab === 'mentors') {
        const q = query(collection(db, 'mentors'), orderBy('rank', 'asc'), limit(100));
        unsubs.push(onSnapshot(q, (snap) => {
          setMentors(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }));
        
        // Load connection requests for Admin review/assignment
        unsubs.push(onSnapshot(collection(db, 'connection_requests'), (snap) => {
          setConnectionRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }));
      }

      if (activeTab === 'system') {
        unsubs.push(onSnapshot(collection(db, 'gamification'), (snap) => {
          const data: Record<string, any> = {};
          snap.docs.forEach(doc => { data[doc.id] = doc.data(); });
          setGamificationData(data);
        }));

        setLoadingStats(true);
        fetch('/api/postgres/users/signup-stats')
          .then(res => res.json())
          .then(resData => {
            if (resData.success && resData.stats) {
              setSignupStats(resData.stats);
            }
          })
          .catch(err => {
            console.error("Failed to fetch daily signup stats from PostgreSQL:", err);
          })
          .finally(() => {
            setLoadingStats(false);
          });
      }

      if (activeTab === 'attendance') {
        const q = query(collection(db, 'user_sessions'), orderBy('entryTime', 'desc'), limit(200));
        unsubs.push(onSnapshot(q, (snap) => {
          setAttendanceRecords(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }, (err) => {
          console.error("Attendance log sync error:", err);
        }));
      }

      // Live subscription to Google Sheets history entries for the SuperAdmin to query at any time
      try {
        const sheetsHistoryQuery = query(collection(db, 'sheets_history'), limit(30));
        unsubs.push(onSnapshot(sheetsHistoryQuery, (snap) => {
          const sorted = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => {
            return new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime();
          });
          setSheetsHistory(sorted);
        }));
      } catch (err) {
        console.error("Failed to fetch sheets history list:", err);
      }

      setLoading(false);
      return () => unsubs.forEach(unsub => unsub());
    }, [isAuthenticated, activeTab]);

  const isMentorSynced = (email: string, name: string) => {
    return mentors.some(m => 
      m.email?.toLowerCase() === email?.toLowerCase() || 
      m.name?.toLowerCase() === name?.toLowerCase()
    );
  };

  const handleMentorAction = async (appId: string, status: 'approved' | 'rejected', email: string, userId: string) => {
    try {
      const { writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(db);
      
      batch.update(doc(db, 'mentor_applications', appId), { status, updatedAt: serverTimestamp() });
      batch.update(doc(db, 'users', userId), { approvalStatus: status, updatedAt: serverTimestamp() });
      
      const auditLogRef = doc(collection(db, 'audit_logs'));
      batch.set(auditLogRef, {
        action: `MENTOR_${status.toUpperCase()}`,
        targetEmail: email,
        targetUserId: userId,
        appId: appId,
        performedBy: auth.currentUser?.email,
        timestamp: serverTimestamp()
      });

      if (status === 'approved') {
        const appSnap = await getDoc(doc(db, 'mentor_applications', appId));
        const appData = appSnap.exists() ? appSnap.data() : {};
        
        batch.update(doc(db, 'users', userId), { 
          role: 'mentor',
          isAuthorized: true,
          expertise: appData.expertise || [],
          interests: appData.interests || [],
          projects: appData.projects || [],
          company: appData.company || '',
          experience: appData.experience || ''
        });

        batch.set(doc(db, 'authorized_mentors', email.toLowerCase()), {
          email: email.toLowerCase(),
          addedBy: auth.currentUser?.email || 'System (Approval)',
          createdAt: serverTimestamp()
        });
      }
      
      await batch.commit();
      
      // Secondary actions (non-blocking)
      sendEmail(
        email,
        `MENTOR APPLICATION STATUS: ${status.toUpperCase()}`,
        `<p>Your mentor application screening is complete. Result: <strong>${status}</strong></p>`
      ).catch(console.error);
      
      setUiNotification({ message: `Mentor application ${status}`, type: 'success' });
    } catch (err) {
      console.error(err);
      setUiNotification({ message: 'Action failed', type: 'error' });
    }
  };

  const handleRecruiterAction = async (appId: string, status: 'approved' | 'rejected', email: string, userId: string) => {
    try {
      const { writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(db);

      batch.update(doc(db, 'recruiter_applications', appId), { 
        status, 
        updatedAt: serverTimestamp() 
      });
      batch.update(doc(db, 'users', userId), { approvalStatus: status, updatedAt: serverTimestamp() });

      const auditLogRef = doc(collection(db, 'audit_logs'));
      batch.set(auditLogRef, {
        action: `RECRUITER_${status.toUpperCase()}`,
        targetEmail: email,
        targetUserId: userId,
        appId: appId,
        performedBy: auth.currentUser?.email,
        timestamp: serverTimestamp()
      });
      
      if (status === 'approved') {
        const appSnap = await getDoc(doc(db, 'recruiter_applications', appId));
        const appData = appSnap.exists() ? appSnap.data() : {};

        batch.update(doc(db, 'users', userId), { 
          role: 'recruiter',
          isAuthorized: true,
          company: appData.companyName || '',
          designation: appData.designation || '',
          industry: appData.industry || '',
          linkedin: appData.linkedin || ''
        });

        batch.set(doc(db, 'authorized_recruiters', email.toLowerCase()), {
          email: email.toLowerCase(),
          addedBy: auth.currentUser?.email || 'System (Approval)',
          createdAt: serverTimestamp()
        });
      }
      
      await batch.commit();
      
      // Secondary actions (non-blocking)
      sendEmail(
        email,
        `RECRUITER APPLICATION STATUS: ${status.toUpperCase()}`,
        `<div style="font-family: sans-serif; padding: 20px;">
           <h2 style="color: ${status === 'approved' ? '#10b981' : '#ef4444'};">Application ${status.toUpperCase()}</h2>
           <p>The Bridgelyn Governance Team has reviewed your recruiter application.</p>
           <p>Outcome: <strong>${status.toUpperCase()}</strong></p>
           ${status === 'approved' ? '<p>You can now log in to access recruiter tools and talent dashboards.</p>' : '<p>Thank you for your interest. Unfortunately, we cannot approve your application at this time.</p>'}
         </div>`
      ).catch(console.error);

      setUiNotification({ message: `Recruiter application ${status}`, type: 'success' });
    } catch (err) {
      console.error(err);
      setUiNotification({ message: 'Action failed', type: 'error' });
    }
  };

  const handleAIAnalysis = async (app: any, collectionName: 'mentor_applications' | 'recruiter_applications' | 'applications') => {
    setAnalyzingId(app.id);
    try {
      const result = await analyzeCandidate(app);
      await updateDoc(doc(db, collectionName, app.id), {
        aiScore: result.score,
        aiReasoning: result.reasoning,
        aiAnalyzedAt: serverTimestamp()
      });
      setUiNotification({ message: 'AI Agent Evaluation Complete', type: 'success' });
    } catch (err) {
      console.error("AI Evaluation failed:", err);
      setUiNotification({ message: 'AI Agent currently offline', type: 'error' });
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleMentorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMentor) {
        await updateDoc(doc(db, 'mentors', editingMentor.id), {
          ...mentorFormData,
          updatedAt: serverTimestamp()
        });
        setUiNotification({ message: 'Mentor updated successfully', type: 'success' });
      } else {
        const id = mentorFormData.name.toLowerCase().replace(/\s+/g, '-');
        await setDoc(doc(db, 'mentors', id), {
          ...mentorFormData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        setUiNotification({ message: 'New mentor added', type: 'success' });
      }
      setIsMentorModalOpen(false);
      setEditingMentor(null);
      setMentorFormData({ name: '', title: '', description: '', image: '', linkedin: '', company: '', email: '', rank: 0 });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'mentors');
    }
  };

  const handleEditMentor = (mentor: any) => {
    setEditingMentor(mentor);
    setMentorFormData({
      name: mentor.name,
      title: mentor.title,
      description: mentor.description,
      image: mentor.image,
      linkedin: mentor.linkedin,
      company: mentor.company,
      email: mentor.email || '',
      rank: mentor.rank || 0
    });
    setIsMentorModalOpen(true);
  };

  const handleDeleteMentor = async (id: string) => {
    if (window.confirm('Erase this mentor from the public directory?')) {
      try {
        await deleteDoc(doc(db, 'mentors', id));
        setUiNotification({ message: 'Mentor deleted', type: 'success' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, 'mentors');
      }
    }
  };

  const handleAchievementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAchievement) {
        await updateDoc(doc(db, 'manual_achievements', editingAchievement.id), {
          ...achievementFormData,
          updatedAt: serverTimestamp()
        });
        setUiNotification({ message: 'Achievement updated', type: 'success' });
      } else {
        const id = `ach-${Date.now()}`;
        await setDoc(doc(db, 'manual_achievements', id), {
          ...achievementFormData,
          createdAt: serverTimestamp()
        });
        setUiNotification({ message: 'Manual achievement published', type: 'success' });
      }
      setIsAchievementModalOpen(false);
      setEditingAchievement(null);
      setAchievementFormData({ title: '', author: '', field: '', content: '', image: '', link: '' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'manual_achievements');
    }
  };

  const handleDeleteAchievement = async (id: string) => {
    if (window.confirm('Delete this achievement?')) {
      try {
        await deleteDoc(doc(db, 'manual_achievements', id));
        setUiNotification({ message: 'Achievement removed', type: 'success' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, 'manual_achievements');
      }
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newAdminEmail.trim().toLowerCase();
    if (!email) return;

    if (authorizedAdmins.some(a => a.email === email)) {
      alert(`Admin ${email} is already whitelisted.`);
      return;
    }

    setIsAdminAdding(true);
    try {
      // Use email as doc ID for easy lookup
      await setDoc(doc(db, 'authorized_admins', email), {
        email: email,
        status: 'approved',
        addedBy: auth.currentUser?.email || 'SuperAdmin',
        rank: 0,
        createdAt: serverTimestamp()
      });
      setNewAdminEmail('');
      setUiNotification({ message: `Admin ${email} authorized successfully.`, type: 'success' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'authorized_admins');
    } finally {
      setIsAdminAdding(false);
    }
  };

  const handleAddAuthorizedMentor = async (email: string) => {
    const e = email.trim().toLowerCase();
    if (!e || !e.includes('@')) {
      setUiNotification({ message: 'Invalid email address.', type: 'error' });
      return;
    }
    try {
      await setDoc(doc(db, 'authorized_mentors', e), {
        email: e,
        addedBy: auth.currentUser?.email || 'SuperAdmin',
        createdAt: serverTimestamp()
      });
      setUiNotification({ message: `Mentor ${e} whitelisted successfully.`, type: 'success' });
      setNewMentorEmail('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'authorized_mentors');
    }
  };

  const handleAddAuthorizedRecruiter = async (email: string) => {
    const e = email.trim().toLowerCase();
    if (!e || !e.includes('@')) {
      setUiNotification({ message: 'Invalid email address.', type: 'error' });
      return;
    }
    try {
      await setDoc(doc(db, 'authorized_recruiters', e), {
        email: e,
        addedBy: auth.currentUser?.email || 'SuperAdmin',
        createdAt: serverTimestamp()
      });
      setUiNotification({ message: `Recruiter ${e} whitelisted successfully.`, type: 'success' });
      setNewRecruiterEmail('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'authorized_recruiters');
    }
  };

  const handleBulkUpload = async (file: File, type: 'mentor' | 'recruiter' | 'student') => {
    try {
      setUiNotification({ message: 'Processing file...', type: 'info' });
      
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      let emails: string[] = [];

      if (fileExt === 'csv') {
        const text = await file.text();
        const result = Papa.parse(text, { header: true });
        emails = result.data
          .map((row: any) => row.email || row.Email || row['Email Address'] || Object.values(row)[0])
          .filter(e => e && typeof e === 'string' && e.includes('@'))
          .map(e => e.trim().toLowerCase());
      } else if (fileExt === 'xlsx' || fileExt === 'xls') {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer);
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const data: any[] = XLSX.utils.sheet_to_json(firstSheet);
        emails = data
          .map((row: any) => row.email || row.Email || row['Email Address'] || Object.values(row)[0])
          .filter(e => e && typeof e === 'string' && e.includes('@'))
          .map(e => e.trim().toLowerCase());
      } else {
        throw new Error('Unsupported file format. Please use CSV or Excel.');
      }

      const uniqueEmails = Array.from(new Set(emails));
      if (uniqueEmails.length === 0) {
        throw new Error('No valid emails found in the file. Ensure you have an "email" column.');
      }

      setUiNotification({ message: `Authorizing ${uniqueEmails.length} accounts...`, type: 'info' });
      
      const collectionName = type === 'mentor' ? 'authorized_mentors' : 
                          type === 'recruiter' ? 'authorized_recruiters' : 'authorized_students';

      // Optimized Bulk Processing using WriteBatch
      const { writeBatch } = await import('firebase/firestore');
      
      // Process in chunks of 450 (Firestore limit is 500)
      const chunkSize = 450;
      let count = 0;
      
      for (let i = 0; i < uniqueEmails.length; i += chunkSize) {
        const batch = writeBatch(db);
        const chunk = uniqueEmails.slice(i, i + chunkSize);
        
        chunk.forEach(email => {
          const e = email.trim().toLowerCase();
          const docRef = doc(db, collectionName, e);
          batch.set(docRef, {
            email: e,
            addedBy: auth.currentUser?.email || 'SuperAdmin (Bulk)',
            createdAt: serverTimestamp()
          });
        });
        
        await batch.commit();
        count += chunk.length;
      }

      setUiNotification({ 
        message: `Successfully authorized ${count} ${type}s.`, 
        type: count > 0 ? 'success' : 'error' 
      });

    } catch (err) {
      console.error("Bulk upload error:", err);
      handleFirestoreError(err, OperationType.WRITE, 'bulk_authorization');
      setUiNotification({ message: err instanceof Error ? err.message : 'Bulk upload failed.', type: 'error' });
    }
  };

  const handleAddAuthorizedStudent = async (email: string) => {
    const e = email.trim().toLowerCase();
    if (!e || !e.includes('@')) {
      setUiNotification({ message: 'Invalid email address.', type: 'error' });
      return;
    }
    try {
      await setDoc(doc(db, 'authorized_students', e), {
        email: e,
        addedBy: auth.currentUser?.email || 'SuperAdmin',
        createdAt: serverTimestamp()
      });
      setUiNotification({ message: `Student ${e} whitelisted successfully.`, type: 'success' });
      setNewStudentEmail('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'authorized_students');
    }
  };

  const handleRevokeAdmin = async (email: string) => {
    if (window.confirm(`Revoke admin access for ${email}?`)) {
      try {
        await deleteDoc(doc(db, 'authorized_admins', email.toLowerCase()));
        setUiNotification({ message: 'Admin access revoked.', type: 'success' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `authorized_admins/${email.toLowerCase()}`);
      }
    }
  };

  const handleRevokeMentor = async (email: string) => {
    if (window.confirm(`Revoke mentor access for ${email}?`)) {
      try {
        await deleteDoc(doc(db, 'authorized_mentors', email.toLowerCase()));
        setUiNotification({ message: 'Mentor access revoked.', type: 'success' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `authorized_mentors/${email.toLowerCase()}`);
      }
    }
  };

  const handleRevokeRecruiter = async (email: string) => {
    if (window.confirm(`Revoke recruiter access for ${email}?`)) {
      try {
        await deleteDoc(doc(db, 'authorized_recruiters', email.toLowerCase()));
        setUiNotification({ message: 'Recruiter access revoked.', type: 'success' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `authorized_recruiters/${email.toLowerCase()}`);
      }
    }
  };

  const handleRevokeStudent = async (email: string) => {
    if (window.confirm(`Revoke student access for ${email}?`)) {
      try {
        await deleteDoc(doc(db, 'authorized_students', email.toLowerCase()));
        setUiNotification({ message: 'Student access revoked.', type: 'success' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `authorized_students/${email.toLowerCase()}`);
      }
    }
  };

  const handleMarkHandled = async (id: string) => {
    await updateDoc(doc(db, 'system_notifications', id), {
      status: 'handled',
      updatedAt: serverTimestamp()
    });
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Erase this record permanently?')) {
      await deleteDoc(doc(db, 'system_notifications', id));
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:60px_60px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent" />
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md relative z-10"
        >
          <div className="text-center mb-10">
            <div className="w-20 h-20 bg-blue-500/10 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-blue-500/20 shadow-2xl">
              <Lock className="w-10 h-10 text-blue-400" />
            </div>
            <h1 className="text-4xl font-bold text-white tracking-tight mb-3 font-display">Ghost Protocol</h1>
            <p className="text-slate-500 font-medium">Restricted Administrative Authorization Required.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Access Sequence</label>
              <div className="relative group">
                <ShieldCheck className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-blue-400 transition-colors" />
                <input 
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Security Token"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-14 pr-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-mono"
                />
              </div>
              {error && (
                <motion.p 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-red-400 text-xs font-bold px-2 flex items-center gap-2 mt-2"
                >
                  <AlertCircle className="w-4 h-4" /> {error}
                </motion.p>
              )}
            </div>

            <button 
              type="submit"
              className="w-full bg-white text-slate-900 py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-white/5 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" /> Initialize Access
            </button>
          </form>

          <p className="text-center mt-12 text-[10px] text-slate-600 font-black uppercase tracking-[0.3em]">
            Bridgelyn Engine • v3.1.0
          </p>
        </motion.div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-6">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] animate-pulse text-center">Initializing Governance Terminal...</p>
        </div>
      </div>
    );
  }

  const pendingMentors = mentorApps.filter(app => app.status === 'pending').length;
  const pendingRecruiters = recruiterApps.filter(app => app.status === 'pending').length;
  const pendingNotifications = notifications.filter(n => n.status !== 'handled').length;

  return (
    <div className="min-h-screen bg-[#020617] text-white pt-9 pb-20 md:pb-0">
      <AnimatePresence>
        {uiNotification && (
          <Notification 
            message={uiNotification.message}
            type={uiNotification.type}
            onClose={() => setUiNotification(null)}
          />
        )}
      </AnimatePresence>
      {/* Sidebar / Navigation (Desktop) */}
      <div className="hidden md:flex fixed left-0 top-9 bottom-0 w-24 bg-black/40 border-r border-white/5 flex-col items-center py-10 z-50 backdrop-blur-xl">
        <div className="w-12 h-12 bg-blue-500/20 rounded-2xl flex items-center justify-center mb-12">
          <ShieldCheck className="w-6 h-6 text-blue-400" />
        </div>

        <div className="flex flex-col gap-6 flex-1">
          <button 
            onClick={() => setActiveTab('mentors')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'mentors' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="Public Mentors"
          >
            <UserIcon className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('student-apps')}
            className={`p-4 rounded-2xl transition-all relative ${activeTab === 'student-apps' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="Student Applications"
          >
            <Zap className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('notifications')}
            className={`p-4 rounded-2xl transition-all relative ${activeTab === 'notifications' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="Notification Queue"
          >
            <Inbox className="w-6 h-6" />
            {pendingNotifications > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-black flex items-center justify-center rounded-full border-2 border-[#020617] animate-pulse">
                {pendingNotifications}
              </span>
            )}
          </button>
          <button 
            onClick={() => setActiveTab('mentor-approval')}
            className={`p-4 rounded-2xl transition-all relative ${activeTab === 'mentor-approval' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="Mentor Approval"
          >
            <UserCheck className="w-6 h-6" />
            {pendingMentors > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-indigo-500 text-white text-[10px] font-black flex items-center justify-center rounded-full border-2 border-[#020617] animate-pulse">
                {pendingMentors}
              </span>
            )}
          </button>
          <button 
            onClick={() => setActiveTab('recruiter-approval')}
            className={`p-4 rounded-2xl transition-all relative ${activeTab === 'recruiter-approval' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="Recruiter Approval"
          >
            <Briefcase className="w-6 h-6" />
            {pendingRecruiters > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 text-white text-[10px] font-black flex items-center justify-center rounded-full border-2 border-[#020617] animate-pulse">
                {pendingRecruiters}
              </span>
            )}
          </button>
          <button 
            onClick={() => setActiveTab('students')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'students' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="Student Matrix"
          >
            <GraduationCap className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('recruiters')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'recruiters' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="Total Recruiters"
          >
            <Users className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('mentor-network')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'mentor-network' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="Mentor Network"
          >
            <ShieldCheck className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('system')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'system' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="System Settings"
          >
            <Settings className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('admin-team')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'admin-team' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="Admin Team"
          >
            <ShieldCheck className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('achievements')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'achievements' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="Success Stories"
          >
            <Trophy className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('authorizations')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'authorizations' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="ID Governance (Mentors/Recruiters/Students)"
          >
            <ShieldCheck className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('attendance')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'attendance' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
            title="User Attendance Logs"
          >
            <Clock className="w-6 h-6" />
          </button>
        </div>

        <button 
          onClick={() => setIsAuthenticated(false)}
          className="p-4 rounded-2xl text-slate-500 hover:text-red-500 hover:bg-red-500/10 transition-all"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Navigation (Bottom Bar) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-20 bg-[#020617]/95 backdrop-blur-2xl border-t border-white/10 flex items-center px-6 z-50 overflow-x-auto no-scrollbar gap-8">
        <button 
          onClick={() => setActiveTab('mentors')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 ${activeTab === 'mentors' ? 'text-blue-400' : 'text-slate-500'}`}
        >
          <UserIcon className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Mentors</span>
        </button>
        <button 
          onClick={() => setActiveTab('student-apps')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 ${activeTab === 'student-apps' ? 'text-blue-400' : 'text-slate-500'}`}
        >
          <Zap className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Stud Apps</span>
        </button>
        <button 
          onClick={() => setActiveTab('notifications')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 relative ${activeTab === 'notifications' ? 'text-blue-400' : 'text-slate-500'}`}
        >
          <Inbox className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Inbox</span>
          {pendingNotifications > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-400 rounded-full animate-ping" />}
        </button>
        <button 
          onClick={() => setActiveTab('mentor-approval')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 relative ${activeTab === 'mentor-approval' ? 'text-indigo-400' : 'text-slate-500'}`}
        >
          <UserCheck className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Apply M</span>
          {pendingMentors > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-indigo-400 rounded-full animate-ping" />}
        </button>
        <button 
          onClick={() => setActiveTab('recruiter-approval')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 relative ${activeTab === 'recruiter-approval' ? 'text-indigo-400' : 'text-slate-500'}`}
        >
          <Briefcase className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Apply R</span>
          {pendingRecruiters > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-400 rounded-full animate-ping" />}
        </button>
        <button 
          onClick={() => setActiveTab('students')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 ${activeTab === 'students' ? 'text-emerald-400' : 'text-slate-500'}`}
        >
          <GraduationCap className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Students</span>
        </button>
        <button 
          onClick={() => setActiveTab('recruiters')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 ${activeTab === 'recruiters' ? 'text-blue-400' : 'text-slate-500'}`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Recruiters</span>
        </button>
        <button 
          onClick={() => setActiveTab('mentor-network')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 ${activeTab === 'mentor-network' ? 'text-indigo-400' : 'text-slate-500'}`}
        >
          <ShieldCheck className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Net Mentors</span>
        </button>
        <button 
          onClick={() => setActiveTab('system')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 ${activeTab === 'system' ? 'text-blue-400' : 'text-slate-500'}`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">System</span>
        </button>
        <button 
          onClick={() => setActiveTab('admin-team')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 ${activeTab === 'admin-team' ? 'text-blue-400' : 'text-slate-500'}`}
        >
          <ShieldCheck className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Admins</span>
        </button>
        <button 
          onClick={() => setActiveTab('authorizations')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 ${activeTab === 'authorizations' ? 'text-emerald-400' : 'text-slate-500'}`}
        >
          <ShieldCheck className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Governance</span>
        </button>
        <button 
          onClick={() => setActiveTab('attendance')}
          className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 ${activeTab === 'attendance' ? 'text-indigo-400' : 'text-slate-500'}`}
        >
          <Clock className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Logs</span>
        </button>
        <button 
          onClick={() => setIsAuthenticated(false)}
          className="flex flex-col items-center gap-1 text-slate-500 flex-shrink-0 min-w-[60px]"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-[7px] font-black uppercase tracking-widest">Exit</span>
        </button>
      </div>

      {/* Main Content */}
      <main className="md:ml-24 p-4 sm:p-8 md:p-12 lg:p-20">
        <header className="mb-16 flex justify-between items-end">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-widest border border-emerald-500/20 mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Super Admin Active
            </div>
            <h1 className="text-5xl md:text-7xl font-bold font-display tracking-tight">Command <span className="text-gradient-blue">Center</span></h1>
          </div>
          <div className="hidden md:block text-right">
            <p className="text-slate-500 font-mono text-xs mb-1 uppercase tracking-widest">Network Status</p>
            <p className="text-emerald-500 font-black text-sm uppercase">All Systems Nominal</p>
          </div>
        </header>

        {/* Google Sheets Sync Control Panel */}
        <div className="mb-12 p-8 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-md space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 mt-1">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2M10 17H8v-2h2v2m0-4H8v-2h2v2m0-4H8V7h2v2m5 8h-3v-2h3v2m0-4h-3v-2h3v2m0-4h-3V7h3v2z"/>
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-white text-lg flex items-center gap-2">
                  Google Sheets & Data Export Hub 
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[9px] font-black uppercase tracking-wider border border-blue-500/20">Real-Time Sync Ready</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Connect your Google Drive to publish live worksheets, or instantly download the current tab list as an offline Microsoft Excel spreadsheet with high-precision timestamping.
                </p>
                
                {/* Visual indicator explaining how to bypass Google's sandbox authorization screen */}
                <div className="mt-3 p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/25 text-amber-300 text-[11px] leading-relaxed max-w-2xl">
                  <span className="font-black uppercase tracking-wider text-amber-400 mr-1.5">💡 Connection Bypass Note:</span>
                  When Google prompts <span className="font-semibold underline">"Google hasn't verified this app"</span> on authentication, simply expand the dropdown by clicking <strong className="text-white hover:underline">"Advanced"</strong> (or <strong className="text-white">"Show Advanced"</strong>), scroll down, and click the link <span className="text-emerald-400 underline font-semibold">"Go to gen-lang-client-0541748973.firebaseapp.com (unsafe)"</span> to complete your workspace sign-in securely.
                </div>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {/* Client-side excel export button - Always available, completely offline, zero authentication needed! */}
              <button
                onClick={handleExcelExport}
                className="px-5 py-3 rounded-2xl bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/10 hover:border-transparent font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-md"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                Download Offline Excel
              </button>

              {sheetsToken ? (
                <>
                  <button
                    onClick={handleSheetsExport}
                    disabled={isExportingSheets}
                    className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg hover:shadow-emerald-500/10 border border-emerald-500/30 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isExportingSheets ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Syncing segment...
                      </>
                    ) : (
                      <>
                        <FileUp className="w-4 h-4" />
                        Sync & Export Tab
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      const confirmed = window.confirm("Are you sure you want to disconnect Google Sheets? Your token will be cleared.");
                      if (confirmed) setSheetsToken(null);
                    }}
                    className="px-4 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white font-bold text-xs uppercase tracking-wider transition-all border border-white/10 cursor-pointer"
                  >
                    Clear Token
                  </button>
                </>
              ) : (
                <button
                  onClick={handleSheetsExport}
                  className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-600/10"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2M10 17H8v-2h2v2m0-4H8v-2h2v2m0-4H8V7h2v2m5 8h-3v-2h3v2m0-4h-3v-2h3v2m0-4h-3V7h3v2z"/>
                  </svg>
                  Connect Google Sheets
                </button>
              )}
            </div>
          </div>

          {/* Historical Generated Sheets Database Section */}
          <div className="pt-2">
            <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-3 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" /> Historically Synced & Generated Sheets ({sheetsHistory.length})
            </h4>
            
            {sheetsHistory.length === 0 ? (
              <div className="p-4 rounded-2xl border border-white/5 bg-white/[0.01] text-xs text-slate-500 text-center">
                No active sheets are logged yet. Click <span className="text-emerald-400 font-semibold">"Connect Google Sheets"</span> or export content to establish your secure live spreadsheet connections!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {sheetsHistory.map((item: any) => (
                  <div key={item.id || item.timestamp} className="p-4 rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-all flex flex-col justify-between gap-3 group">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-white/5 text-[9px] font-bold text-slate-300 border border-white/5 uppercase">
                          Tab: {item.tab || 'Export'}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {item.timestamp ? new Date(item.timestamp).toLocaleString() : 'N/A'}
                        </span>
                      </div>
                      <h5 className="font-bold text-white text-xs truncate mt-2 group-hover:text-emerald-400 transition-colors">
                        {item.title || 'Bridgelyn Sheet'}
                      </h5>
                      <p className="text-[10px] text-zinc-500 mt-1 truncate">
                        Synced by: {item.generatedBy || 'System'}
                      </p>
                    </div>
                    
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-white/5 hover:bg-emerald-600/20 text-slate-300 hover:text-emerald-400 border border-white/10 hover:border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all w-full text-center"
                    >
                      <span>Open Backend Sheet</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'student-apps' ? (
            <motion.div
              key="student-apps"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                  <h2 className="text-3xl font-bold flex items-center gap-3">
                    <Zap className="w-8 h-8 text-blue-400" /> Talent Discovery Queue
                  </h2>
                  <div className="flex items-center gap-4">
                    <div className="relative group w-full md:w-96">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input 
                        type="text"
                        placeholder="Search student applications..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                      />
                    </div>
                    <div className="px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-500 whitespace-nowrap">
                      {studentApps.length} Signals
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-[40px] border border-white/10 bg-white/5">
                  <table className="w-full text-left border-collapse min-w-[1000px]">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/5">
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Candidate</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">AI Agent Score</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Feedback Path</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {studentApps
                        .filter(app => 
                           (app.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (app.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (app.college || '').toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map(app => (
                        <tr key={app.id} className="group hover:bg-white/5 transition-all">
                          <td className="px-8 py-8">
                            <div className="flex items-center gap-4">
                               <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                                  <GraduationCap className="w-6 h-6" />
                               </div>
                               <div>
                                  <p className="font-bold text-white text-lg leading-tight mb-1">{app.name}</p>
                                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none">
                                    {app.college || 'Independent'} • {app.role || 'Scholar'}
                                  </p>
                               </div>
                            </div>
                          </td>
                          <td className="px-8 py-8">
                            <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                              app.status === 'pending' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                              app.status === 'reviewed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                              'bg-slate-500/10 text-slate-500 border-slate-500/20'
                            }`}>
                              {app.status || 'PENDING'}
                            </span>
                          </td>
                          <td className="px-8 py-8">
                             <div className="flex items-center gap-3">
                               {analyzingId === app.id ? (
                                 <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                               ) : (
                                 <button 
                                   onClick={() => handleAIAnalysis(app, 'applications')}
                                   className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm border transition-all ${
                                     app.aiScore >= 80 ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                                     app.aiScore >= 60 ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' :
                                     app.aiScore ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
                                     'bg-white/5 border-white/10 text-slate-500 hover:border-blue-500/50 hover:bg-blue-500/10 hover:text-blue-400'
                                   }`}
                                 >
                                   {app.aiScore ? `${app.aiScore}%` : <Sparkles className="w-5 h-5" />}
                                 </button>
                               )}
                             </div>
                          </td>
                          <td className="px-8 py-8">
                            <div className="max-w-[300px]">
                               <p className="text-xs text-slate-400 font-medium italic line-clamp-2 group-hover:line-clamp-none transition-all">
                                 {app.aiReasoning || 'Evaluation stream pending...'}
                               </p>
                            </div>
                          </td>
                          <td className="px-8 py-8 text-right">
                            <div className="flex items-center justify-end gap-3 translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all">
                               <button 
                                 onClick={async () => { await updateDoc(doc(db, 'applications', app.id), { status: 'reviewed', updatedAt: serverTimestamp() }); setUiNotification({ message: 'Candidate Vetted', type: 'success' }) }}
                                 className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all shadow-lg"
                                 title="Verify Application"
                               >
                                 <CheckCircle2 className="w-5 h-5" />
                               </button>
                               <button 
                                 onClick={async () => { if(window.confirm('Mark as Rejected?')) await updateDoc(doc(db, 'applications', app.id), { status: 'rejected', updatedAt: serverTimestamp() }) }}
                                 className="p-3 rounded-2xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-lg"
                                 title="Block Application"
                               >
                                 <X className="w-5 h-5" />
                               </button>
                               <button 
                                 onClick={async () => { if(window.confirm('Delete this record?')) await deleteDoc(doc(db, 'applications', app.id)) }}
                                 className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 hover:bg-red-900/50 hover:text-white transition-all"
                                 title="Wipe Data"
                               >
                                 <Trash2 className="w-5 h-5" />
                               </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
            </motion.div>
          ) : activeTab === 'mentor-approval' ? (
            <motion.div
              key="mentor-approval"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                  <h2 className="text-3xl font-bold flex items-center gap-3">
                    <UserCheck className="w-8 h-8 text-indigo-400" /> Mentor Approval Table
                  </h2>
                  <div className="relative group w-full md:w-96">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="text"
                      placeholder="Search mentor applications..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto rounded-[40px] border border-white/10 bg-white/5">
                  <table className="w-full text-left border-collapse min-w-[1000px]">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/5">
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Mentor Name</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Email ID</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Designation</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Company</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">AI Score</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">LinkedIn</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Date</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {mentorApps
                        .filter(app => 
                          (app.fullName || app.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (app.officialEmail || app.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (app.company || '').toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map(app => (
                        <tr key={app.id} className="group hover:bg-white/5 transition-all">
                          <td className="px-8 py-6 font-bold text-white">{app.fullName || app.name}</td>
                          <td className="px-8 py-6 text-slate-400 text-sm">{app.officialEmail || app.email}</td>
                          <td className="px-8 py-6 text-indigo-400 font-medium text-sm">{app.designation}</td>
                          <td className="px-8 py-6 text-slate-300 font-bold text-sm">{app.company}</td>
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-3">
                              {analyzingId === app.id ? (
                                <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                              ) : (
                                <button 
                                  onClick={() => handleAIAnalysis(app, 'mentor_applications')}
                                  className={`px-3 py-1 rounded-lg text-[10px] font-black border transition-all ${
                                    app.aiScore >= 80 ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                                    app.aiScore >= 60 ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' :
                                    app.aiScore ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
                                    'bg-white/5 border-white/10 text-slate-500 hover:border-indigo-500/50 hover:text-indigo-400'
                                  }`}
                                >
                                  {app.aiScore ? `${app.aiScore}%` : <Sparkles className="w-3 h-3" />}
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <a href={app.linkedin} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline flex items-center gap-1.5 text-xs font-bold">
                              LinkedIn <ExternalLink className="w-3 h-3" />
                            </a>
                          </td>
                          <td className="px-8 py-6">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                              app.status === 'pending' ? 'bg-amber-500/10 text-amber-400' : 
                              app.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400' : 
                              'bg-red-500/10 text-red-400'
                            }`}>
                              {app.status || 'pending'}
                            </span>
                          </td>
                          <td className="px-8 py-6 text-[10px] text-slate-500 font-mono">
                            {app.submittedAt?.toDate ? new Date(app.submittedAt.toDate()).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-8 py-6 text-right">
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => setSelectedApp({...app, type: 'mentor'})}
                                className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-all border border-white/10"
                                title="View Profile"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </button>
                              {(!app.status || app.status === 'pending') ? (
                                <>
                                  <button 
                                    onClick={() => handleMentorAction(app.id, 'approved', app.officialEmail || app.email, app.userId)}
                                    className="p-2 rounded-xl bg-emerald-600/10 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all shadow-lg shadow-emerald-500/5 group/btn relative"
                                    title="Approve"
                                  >
                                    <CheckCircle2 className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => handleMentorAction(app.id, 'rejected', app.officialEmail || app.email, app.userId)}
                                    className="p-2 rounded-xl bg-red-600/10 text-red-400 hover:bg-red-600 hover:text-white transition-all shadow-lg shadow-red-500/5"
                                    title="Reject"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </>
                              ) : (
                                <button className="p-2 rounded-xl bg-white/5 text-slate-500 cursor-default">
                                  <ShieldCheck className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'recruiter-approval' ? (
            <motion.div
              key="recruiter-approval"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                  <h2 className="text-3xl font-bold flex items-center gap-3">
                    <Briefcase className="w-8 h-8 text-blue-400" /> Recruiter Approval Table
                  </h2>
                  <div className="relative group w-full md:w-96">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="text"
                      placeholder="Search recruiter applications..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto rounded-[40px] border border-white/10 bg-white/5">
                  <table className="w-full text-left border-collapse min-w-[1000px]">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/5">
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Recruiter Name</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Official Email</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Designation</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Organization</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">AI Score</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">LinkedIn</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Date</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {recruiterApps
                        .filter(app => 
                          (app.fullName || app.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (app.officialEmail || app.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (app.companyName || '').toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map(app => (
                        <tr key={app.id} className="group hover:bg-white/5 transition-all">
                          <td className="px-8 py-6 font-bold text-white">{app.fullName || app.name}</td>
                          <td className="px-8 py-6 text-slate-400 text-sm">{app.officialEmail || app.email}</td>
                          <td className="px-8 py-6 text-emerald-400 font-medium text-sm">{app.designation}</td>
                          <td className="px-8 py-6 text-slate-300 font-bold text-sm">{app.companyName}</td>
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-3">
                              {analyzingId === app.id ? (
                                <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                              ) : (
                                <button 
                                  onClick={() => handleAIAnalysis(app, 'recruiter_applications')}
                                  className={`px-3 py-1 rounded-lg text-[10px] font-black border transition-all ${
                                    app.aiScore >= 80 ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                                    app.aiScore >= 60 ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' :
                                    app.aiScore ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
                                    'bg-white/5 border-white/10 text-slate-500 hover:border-indigo-500/50 hover:text-indigo-400'
                                  }`}
                                >
                                  {app.aiScore ? `${app.aiScore}%` : <Sparkles className="w-3 h-3" />}
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <a href={app.linkedin} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline flex items-center gap-1.5 text-xs font-bold">
                              LinkedIn <ExternalLink className="w-3 h-3" />
                            </a>
                          </td>
                          <td className="px-8 py-6">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                              app.status === 'pending' ? 'bg-amber-500/10 text-amber-400' : 
                              app.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400' : 
                              'bg-red-500/10 text-red-400'
                            }`}>
                              {app.status || 'pending'}
                            </span>
                          </td>
                          <td className="px-8 py-6 text-[10px] text-slate-500 font-mono">
                            {app.submittedAt?.toDate ? new Date(app.submittedAt.toDate()).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-8 py-6 text-right">
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => setSelectedApp({...app, type: 'recruiter'})}
                                className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-all border border-white/10"
                                title="View Profile"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </button>
                              {(!app.status || app.status === 'pending') ? (
                                <>
                                  <button 
                                    onClick={() => handleRecruiterAction(app.id, 'approved', app.officialEmail || app.email, app.userId)}
                                    className="p-2 rounded-xl bg-emerald-600/10 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all shadow-lg"
                                  >
                                    <CheckCircle2 className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => handleRecruiterAction(app.id, 'rejected', app.officialEmail || app.email, app.userId)}
                                    className="p-2 rounded-xl bg-red-600/10 text-red-400 hover:bg-red-600 hover:text-white transition-all shadow-lg"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </>
                              ) : (
                                <button className="p-2 rounded-xl bg-white/5 text-slate-500 cursor-default">
                                  <ShieldCheck className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'students' ? (
            <motion.div
              key="students"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                <h2 className="text-3xl font-bold flex items-center gap-3">
                  <GraduationCap className="w-8 h-8 text-emerald-400" /> Student Matrix
                </h2>
                <div className="relative group w-full md:w-96">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="text"
                    placeholder="Search by name, email, or college..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-[40px] border border-white/10 bg-white/5">
                <table className="w-full text-left border-collapse min-w-[1000px]">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5">
                      <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Student Name</th>
                      <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Email ID</th>
                      <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Bridgelyn Tier</th>
                      <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">XP Points</th>
                      <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">College/Institution</th>
                      <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {students
                      .filter(s => 
                        (s.displayName || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                        (s.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (s.collegeName || '').toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map(student => {
                        const gData = gamificationData[student.id] || { xp: 0, level: 1 };
                        const isMentorReady = gData.level >= 8;
                        
                        return (
                        <tr key={student.id} className="group hover:bg-white/5 transition-all">
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 font-bold border border-blue-500/10">
                                {student.displayName?.[0] || student.email?.[0]}
                              </div>
                              <div>
                                  <p className="font-bold text-white text-base">{student.displayName || 'Anonymous'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6 text-slate-400 text-sm">{student.email}</td>
                          <td className="px-8 py-6">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                               <Zap className="w-3 h-3 text-indigo-400" />
                               <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Level {gData.level}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="text-sm font-mono text-white font-bold">{gData.xp.toLocaleString()} XP</div>
                          </td>
                          <td className="px-8 py-6 text-slate-300 font-medium text-sm">{student.collegeName || student.college || 'N/A'}</td>
                          <td className="px-8 py-6 text-right">
                             <div className="flex justify-end gap-2">
                               {isMentorReady && (
                                 <button 
                                   onClick={async () => {
                                      if (confirm(`Do you want to promote ${student.displayName} to Mentor?`)) {
                                          try {
                                              await updateDoc(doc(db, 'users', student.id), {
                                                  role: 'mentor',
                                                  isAuthorized: true,
                                                  approvalStatus: 'approved',
                                                  updatedAt: serverTimestamp()
                                              });
                                              setUiNotification({ message: 'Student promoted to Mentor!', type: 'success' });
                                          } catch (err) {
                                              handleFirestoreError(err, OperationType.UPDATE, `users/${student.id}`);
                                          }
                                      }
                                   }}
                                   className="px-3 py-1.5 rounded-xl bg-indigo-600/10 text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all text-[10px] font-black uppercase tracking-widest border border-indigo-500/20 flex items-center gap-2"
                                   title="Promote to Mentor"
                                 >
                                    <ShieldCheck className="w-4 h-4" /> Promote
                                 </button>
                               )}
                               <button className="p-2 rounded-xl bg-white/5 text-slate-500 hover:text-blue-400 transition-all hover:bg-blue-500/10 border border-white/10">
                                  <ExternalLink className="w-4 h-4" />
                               </button>
                             </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          ) : activeTab === 'mentor-network' ? (
            <motion.div
              key="mentor-network"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                  <div className="space-y-3">
                    <h2 className="text-3xl font-bold flex items-center gap-3">
                      <ShieldCheck className="w-8 h-8 text-indigo-400" /> Verified Mentor Network
                    </h2>
                    <p className="text-xs text-slate-400">Manage verified mentors and route incoming student connection requests.</p>
                  </div>
                  <div className="flex items-center gap-4 bg-white/5 border border-white/10 p-1.5 rounded-[20px]">
                    <button
                      onClick={() => setMentorNetworkSubTab('roster')}
                      className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${mentorNetworkSubTab === 'roster' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                    >
                      Cohort Roster
                    </button>
                    <button
                      onClick={() => setMentorNetworkSubTab('student-requests')}
                      className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 relative ${mentorNetworkSubTab === 'student-requests' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                    >
                      Connectivity Requests
                      {connectionRequests.filter(c => c.adminStatus === 'pending').length > 0 && (
                        <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                          {connectionRequests.filter(c => c.adminStatus === 'pending').length}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {mentorNetworkSubTab === 'roster' ? (
                  <>
                    <div className="flex justify-end gap-6 mb-8">
                      <div className="relative group w-full md:w-96">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input 
                          type="text"
                          placeholder="Search verified mentors..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-[40px] border border-white/10 bg-white/5">
                      <table className="w-full text-left border-collapse min-w-[1000px]">
                        <thead>
                          <tr className="border-b border-white/10 bg-white/5">
                            <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Mentor Identity</th>
                            <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Company / Role</th>
                            <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Expertise</th>
                            <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</th>
                            <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Verification</th>
                            <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {allMentors
                            .filter(u => 
                              (u.displayName || u.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                              (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                              (u.company || '').toLowerCase().includes(searchQuery.toLowerCase())
                            )
                            .map(u => (
                            <tr key={u.id} className="group hover:bg-white/5 transition-all">
                              <td className="px-8 py-6">
                                <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                                    {u.photoURL ? <img src={u.photoURL} alt="" className="w-full h-full rounded-xl object-cover" /> : <UserIcon className="w-5 h-5" />}
                                  </div>
                                  <div>
                                    <div className="font-bold text-white">{u.displayName || u.name || 'Anonymous Mentor'}</div>
                                    <div className="text-[10px] text-slate-500 font-mono">{u.email}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-8 py-6">
                                <p className="text-slate-300 font-medium text-sm">{u.company || 'N/A'}</p>
                                <p className="text-blue-400 text-[10px] uppercase font-black tracking-widest">{u.designation || u.title || 'Mentor'}</p>
                              </td>
                              <td className="px-8 py-6">
                                <div className="flex flex-wrap gap-1">
                                  {(u.expertise || u.skills || []).slice(0, 2).map((skill: string, i: number) => (
                                    <span key={i} className="px-2 py-0.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[8px] font-black uppercase tracking-widest">
                                      {skill}
                                    </span>
                                  ))}
                                  {(u.expertise?.length > 2) && <span className="text-[8px] text-slate-600 font-bold">+{u.expertise.length - 2}</span>}
                                </div>
                              </td>
                              <td className="px-8 py-6">
                                <div className="flex items-center gap-2">
                                  <span className={`w-2 h-2 rounded-full ${u.status === 'online' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-700'}`} />
                                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{u.status || 'offline'}</span>
                                </div>
                              </td>
                              <td className="px-8 py-6 text-[10px] text-indigo-400 font-black uppercase tracking-widest">
                                {u.approvalStatus === 'approved' ? 'Verified Node' : 'Verification Active'}
                              </td>
                              <td className="px-8 py-6 text-right">
                                  {isMentorSynced(u.email, u.displayName || u.name) ? (
                                    <div className="flex flex-col items-center gap-1">
                                      <div className="px-4 py-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-black uppercase tracking-widest">
                                        Linked to Public
                                      </div>
                                      <button 
                                        onClick={() => {
                                          const existing = mentors.find(m => m.email?.toLowerCase() === u.email?.toLowerCase() || m.name?.toLowerCase() === (u.displayName || u.name)?.toLowerCase());
                                          if (existing) {
                                            setEditingMentor(existing);
                                            setMentorFormData({
                                              name: existing.name || '',
                                              title: existing.title || '',
                                              description: existing.description || '',
                                              image: existing.image || '',
                                              linkedin: existing.linkedin || '',
                                              company: existing.company || '',
                                              email: u.email,
                                              rank: existing.rank || 0
                                            });
                                            setActiveTab('mentors');
                                            setIsMentorModalOpen(true);
                                          }
                                        }}
                                        className="text-[8px] text-blue-400 hover:underline font-bold uppercase"
                                      >
                                        Update Public Profile
                                      </button>
                                    </div>
                                  ) : (
                                    <button 
                                      onClick={() => {
                                        setMentorFormData({
                                          name: u.displayName || u.name || '',
                                          title: u.designation || u.title || 'Expert Mentor',
                                          description: u.bio || `Industry expert with focus on ${u.expertise ? u.expertise[0] : 'technical leadership'}.`,
                                          image: u.photoURL || '',
                                          linkedin: u.linkedin || '',
                                          company: u.company || '',
                                          email: u.email,
                                          rank: 0
                                        });
                                        setActiveTab('mentors');
                                        setIsMentorModalOpen(true);
                                      }}
                                      className="px-4 py-2 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20 text-[9px] font-black uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all shadow-lg"
                                    >
                                      Sync to Public
                                    </button>
                                  )}
                                </td>
                            </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Student connectivity queue & Assignment Board</p>
                      <button
                        onClick={() => {
                          if (confirm('Are you sure you want to clear/reset mock test connection records?')) {
                            // Friendly local support
                          }
                        }}
                        className="text-[9px] text-indigo-400 font-bold uppercase hover:underline"
                      >
                        Reset System Cache
                      </button>
                    </div>

                    {connectionRequests.length === 0 ? (
                      <div className="py-24 border border-dashed border-white/10 rounded-[40px] text-center bg-white/5 space-y-4">
                        <Network className="w-12 h-12 text-slate-700 mx-auto" />
                        <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">No Connectivity Requests found in state</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-6">
                        {connectionRequests.map((req) => {
                          // Compile list of possible destination mentors
                          // Use either the public "mentors" profiles or users whose role is "mentor"
                          const currentChosenMentorId = selectedRoutingMentor[req.id] || req.mentorId || '';
                          
                          return (
                            <div key={req.id} className="p-8 bg-white/5 border border-white/10 rounded-[32px] flex flex-col md:flex-row justify-between gap-8 items-start hover:border-white/20 transition-all">
                              <div className="space-y-6 flex-1 w-full">
                                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 text-xs font-bold font-mono">
                                      {req.studentEmail?.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                      <h4 className="text-sm font-bold text-white mb-0.5">{req.studentName || 'Student'}</h4>
                                      <p className="text-[10px] text-slate-500 font-mono">{req.studentEmail}</p>
                                    </div>
                                  </div>
                                  <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                                    req.adminStatus === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' :
                                    req.adminStatus === 'rejected' ? 'bg-rose-500/10 text-rose-400 border-rose-500/25' :
                                    'bg-amber-500/10 text-amber-400 border-amber-500/25 animate-pulse'
                                  }`}>
                                    {req.adminStatus === 'approved' ? 'Routed & Active' : req.adminStatus === 'rejected' ? 'Declined Match' : 'Awaiting Routing'}
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="space-y-1 p-4 bg-black/30 rounded-2xl border border-white/5">
                                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">Connection Phase</span>
                                    <p className="font-bold text-xs text-white uppercase flex items-center gap-1.5">
                                      {req.type === 'virtual' && <><Video className="w-3.5 h-3.5 text-blue-400" /> Phase 1: Virtual Meet</>}
                                      {req.type === 'phone' && <><Phone className="w-3.5 h-3.5 text-emerald-400" /> Phase 2: Phone connect</>}
                                      {req.type === 'inperson' && <><MapPin className="w-3.5 h-3.5 text-amber-400" /> Phase 3: In-Person Meet</>}
                                      {!req.type && <><Video className="w-3.5 h-3.5 text-slate-400" /> Legacy Standard Meet</>}
                                    </p>
                                  </div>

                                  {req.type === 'phone' && (
                                    <div className="space-y-1 p-4 bg-emerald-500/5 rounded-2xl border border-emerald-500/10">
                                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">Student Mobile</span>
                                      <p className="font-mono text-xs text-emerald-400 font-bold">{req.phoneNumber || '(No details)'}</p>
                                    </div>
                                  )}

                                  {req.type === 'inperson' && (
                                    <div className="space-y-1 p-4 bg-amber-500/5 rounded-2xl border border-amber-500/10">
                                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">In-Person Details (Calendar Block)</span>
                                      <p className="text-xs text-amber-400 font-bold font-mono">📅 {req.bookingDate} | ⏰ {req.bookingTime}</p>
                                    </div>
                                  )}
                                </div>

                                {req.message && (
                                  <div className="p-4 rounded-2xl bg-black/40 border border-white/5 font-medium text-xs text-slate-400 italic">
                                    "{req.message}"
                                  </div>
                                )}

                                <div className="text-[10px] text-slate-500 font-mono">
                                  Original Targeted Mentor: <strong className="text-slate-300 font-sans">{req.mentorName || 'Unspecified'}</strong>
                                </div>
                              </div>

                              <div className="w-full md:w-80 bg-black/20 p-6 rounded-3xl border border-white/10 space-y-4 flex flex-col justify-between">
                                <div className="space-y-2">
                                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Assign / Route Destination</label>
                                  <select
                                    value={currentChosenMentorId}
                                    onChange={(e) => {
                                      setSelectedRoutingMentor({
                                        ...selectedRoutingMentor,
                                        [req.id]: e.target.value
                                      });
                                    }}
                                    className="w-full bg-slate-900 border border-white/10 rounded-xl py-2 px-3 text-xs text-white focus:outline-none"
                                  >
                                    <option value="">-- Choose New Assignee --</option>
                                    {allMentors.map((m) => (
                                      <option key={m.id} value={m.id}>
                                        {m.displayName || m.name || m.email} ({m.company || 'Mentor'})
                                      </option>
                                    ))}
                                    {mentors.map((m) => (
                                      <option key={m.id} value={m.id}>
                                        {m.name || m.email} ({m.company || 'Mentor'})
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleAdminRouteMatch(req.id, currentChosenMentorId, 'reject')}
                                    className="p-3 w-1/4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center"
                                  >
                                    <Ban className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleAdminRouteMatch(req.id, currentChosenMentorId, 'approve')}
                                    disabled={!currentChosenMentorId}
                                    className="py-3 px-4 flex-1 rounded-xl bg-blue-600 text-white font-black text-[9px] uppercase tracking-widest hover:bg-blue-500 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-40"
                                  >
                                    <Check className="w-4 h-4" /> Match & Assign
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          ) : activeTab === 'recruiters' ? (
            <motion.div
              key="recruiters"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                  <h2 className="text-3xl font-bold flex items-center gap-3">
                    <Users className="w-8 h-8 text-blue-400" /> Active Recruiter Matrix
                  </h2>
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => { setActiveTab('authorizations'); setAuthSubTab('recruiter'); }}
                      className="px-6 py-4 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black uppercase tracking-widest shadow-xl flex items-center gap-2"
                    >
                      <Briefcase className="w-4 h-4" /> Authorize New Recruiter
                    </button>
                    <div className="relative group w-full md:w-96">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input 
                        type="text"
                        placeholder="Search recruiters..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-[40px] border border-white/10 bg-white/5">
                  <table className="w-full text-left border-collapse min-w-[1000px]">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/5">
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Recruiter</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Company</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Designation</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Email</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</th>
                        <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Activity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {recruiters
                        .filter(u => 
                          (u.displayName || u.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (u.company || '').toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map(u => (
                        <tr key={u.id} className="group hover:bg-white/5 transition-all">
                          <td className="px-8 py-6 border-l-4 border-transparent group-hover:border-blue-500">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                                {u.photoURL ? <img src={u.photoURL} alt="" className="w-full h-full rounded-xl object-cover" /> : <UserIcon className="w-5 h-5" />}
                              </div>
                              <div className="font-bold text-white">{u.displayName || u.name || 'Incognito Agent'}</div>
                            </div>
                          </td>
                          <td className="px-8 py-6 text-slate-300 font-medium">{u.company || 'N/A'}</td>
                          <td className="px-8 py-6 text-blue-400 text-xs font-black uppercase tracking-widest">{u.designation || 'N/A'}</td>
                          <td className="px-8 py-6 text-slate-400 text-sm">{u.email}</td>
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${u.status === 'online' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-700'}`} />
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{u.status || 'offline'}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6 text-right font-mono text-[10px] text-slate-500">
                            {u.lastActive?.toDate ? new Date(u.lastActive.toDate()).toLocaleString() : 'UNKNOWN'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'notifications' ? (
            <motion.div 
              key="notifications"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                <div className="p-8 rounded-[40px] bg-white/5 border border-white/10">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 mb-6">
                    <Inbox className="w-6 h-6" />
                  </div>
                  <p className="text-3xl font-black mb-1">{notifications.length}</p>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Inquiries</p>
                </div>
                <div className="p-8 rounded-[40px] bg-white/5 border border-white/10">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-400 mb-6">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <p className="text-3xl font-black mb-1">{notifications.filter(n => n.type === 'mentor_interest').length}</p>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Mentor Interests</p>
                </div>
                <div className="p-8 rounded-[40px] bg-white/5 border border-white/10">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-6">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <p className="text-3xl font-black mb-1">{notifications.filter(n => n.status === 'handled').length}</p>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Handled Tasks</p>
                </div>
                <div className="p-8 rounded-[40px] bg-white/5 border border-white/10">
                  <div className="w-12 h-12 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-400 mb-6">
                    <Users className="w-6 h-6" />
                  </div>
                  <p className="text-3xl font-black mb-1">{authorizedAdmins.length}</p>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Admin Team</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 pb-4 border-b border-white/5 gap-4">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <Bell className="w-6 h-6 text-blue-400" /> Interaction Queue
                </h2>
                <div className="flex items-center gap-2 bg-white/5 p-1 rounded-2xl border border-white/10">
                  <button 
                    onClick={() => setFilterMode('all')}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filterMode === 'all' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
                  >
                    Archive
                  </button>
                  <button 
                    onClick={() => setFilterMode('pending')}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filterMode === 'pending' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
                  >
                    Active
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-32">
                  <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                </div>
              ) : notifications.filter(n => filterMode === 'pending' ? n.status !== 'handled' : true).length === 0 ? (
                <div className="text-center py-32 bg-white/5 rounded-[40px] border border-dashed border-white/10">
                  <p className="text-slate-500 font-medium">No {filterMode === 'pending' ? 'pending' : ''} messages found in the records.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {notifications
                    .filter(notification => filterMode === 'pending' ? notification.status !== 'handled' : true)
                    .map((notification, index) => (
                    <div 
                      key={notification.id ? `${notification.id}-${index}` : index}
                      className={`p-8 rounded-[40px] bg-white/5 border transition-all hover:bg-white/10 flex flex-col md:flex-row gap-8 items-start md:items-center ${notification.status === 'unread' ? 'border-blue-500/50 shadow-lg shadow-blue-500/5' : 'border-white/10'}`}
                    >
                      <div className="flex items-center gap-6 flex-1">
                        <div className={`w-16 h-16 rounded-3xl flex items-center justify-center border shadow-inner ${
                          notification.type === 'contact_form' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 
                          notification.type === 'system_alert' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                          notification.type === 'mentor_interest' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                          notification.type === 'mentor_request' ? 'bg-blue-600/10 text-blue-400 border-blue-500/20' :
                          notification.type === 'query_portal' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                          'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        }`}>
                          {notification.type === 'system_alert' ? <ShieldAlert className="w-8 h-8" /> : 
                           notification.type === 'mentor_interest' || notification.type === 'mentor_request' ? <UserCheck className="w-8 h-8" /> :
                           notification.type === 'query_portal' ? <MessageSquare className="w-8 h-8" /> :
                           <Mail className="w-8 h-8" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-3 mb-1">
                             <span className={`text-[10px] font-black uppercase tracking-widest ${
                               notification.type === 'system_alert' ? 'text-red-500' : 
                               notification.type === 'mentor_interest' ? 'text-amber-500' : 
                               notification.type === 'mentor_request' ? 'text-blue-400' :
                               notification.type === 'query_portal' ? 'text-blue-500' :
                               'text-indigo-500'
                             }`}>
                               {notification.type.replace('_', ' ')}
                             </span>
                             <span className="text-[10px] text-slate-600 font-mono flex items-center gap-1.5"><Clock className="w-3 h-3" /> {notification.createdAt?.toDate ? new Date(notification.createdAt.toDate()).toLocaleString() : 'Recent'}</span>
                          </div>
                          <h4 className="text-xl md:text-2xl font-bold text-white mb-2">{notification.subject || 'System Event Alert'}</h4>
                          <div className="flex items-center gap-4 text-sm font-medium text-slate-400">
                             <span className="font-bold text-slate-200">{notification.fromName || 'Anonymous User'}</span>
                             {notification.fromEmail && <span>({notification.fromEmail})</span>}
                          </div>
                        </div>
                      </div>

                      <div className="w-full md:w-1/3 p-6 rounded-3xl bg-black/40 border border-white/5">
                        <p className="text-sm text-slate-300 leading-relaxed font-medium italic">"{notification.message}"</p>
                      </div>

                      <div className="flex gap-3 w-full md:w-auto">
                        {notification.status === 'unread' && (
                          <button 
                            onClick={() => handleMarkHandled(notification.id)}
                            className="flex-1 md:flex-none px-6 py-3 rounded-2xl bg-blue-600 text-white font-black uppercase text-[10px] tracking-widest hover:bg-blue-500 shadow-xl"
                          >
                            Mark Handled
                          </button>
                        )}
                        <button 
                          onClick={() => handleDelete(notification.id)}
                          className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 hover:text-red-500 hover:bg-red-500/10 transition-all"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ) : activeTab === 'mentors' ? (
            <motion.div 
              key="mentors"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pb-4 border-b border-white/5 gap-6">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <UserCheck className="w-6 h-6 text-blue-400" /> Public Mentor Directory
                </h2>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => { setActiveTab('authorizations'); setAuthSubTab('mentor'); }}
                    className="px-6 py-3 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 font-black uppercase text-[10px] tracking-widest hover:bg-indigo-600 hover:text-white shadow-xl flex items-center gap-2 transition-all"
                  >
                    <ShieldCheck className="w-4 h-4" /> Whitelist Mentor
                  </button>
                  <button 
                    onClick={() => {
                      setEditingMentor(null);
                      setMentorFormData({ name: '', title: '', description: '', image: '', linkedin: '', company: '', email: '', rank: 0 });
                      setIsMentorModalOpen(true);
                    }}
                    className="px-6 py-3 rounded-2xl bg-blue-600 text-white font-black uppercase text-[10px] tracking-widest hover:bg-blue-500 shadow-xl flex items-center gap-2 transition-all"
                  >
                    <Users className="w-4 h-4" /> Add Public Mentor
                  </button>
                </div>
              </div>

              {/* Mentor Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...mentors].sort((a, b) => {
                  const ra = a.rank === 0 || a.rank === undefined ? 999999 : a.rank;
                  const rb = b.rank === 0 || b.rank === undefined ? 999999 : b.rank;
                  return ra - rb;
                }).map(mentor => (
                  <div key={mentor.id} className="p-8 rounded-[40px] bg-white/5 border border-white/10 group hover:border-blue-500/30 transition-all">
                      <div className="flex items-center gap-6 mb-6">
                        <div className="w-20 h-20 rounded-3xl overflow-hidden bg-black border border-white/10 relative">
                          <img src={mentor.image || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop'} alt={mentor.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          <div className="absolute bottom-1 right-1 bg-blue-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full border border-white/10">
                            Rank: {mentor.rank || 0}
                          </div>
                        </div>
                        <div>
                        <h4 className="text-xl font-bold text-white">{mentor.name}</h4>
                        <p className="text-xs text-blue-400 font-black uppercase tracking-widest">{mentor.title}</p>
                        <p className="text-[10px] text-slate-500 font-medium">{mentor.company}</p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-400 line-clamp-3 mb-6 italic">"{mentor.description}"</p>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleEditMentor(mentor)}
                        className="flex-1 py-3 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDeleteMentor(mentor.id)}
                        className="flex-1 py-3 rounded-xl bg-red-500/10 border border-red-500/10 text-red-500 text-[10px] font-black uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add/Edit Modal */}
              <AnimatePresence>
                {isMentorModalOpen && (
                  <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setIsMentorModalOpen(false)}
                      className="absolute inset-0 bg-[#020617]/80 backdrop-blur-xl"
                    />
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: 20 }}
                      className="relative w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-[40px] p-8 md:p-12 shadow-2xl overflow-y-auto max-h-[90vh]"
                    >
                      <h3 className="text-3xl font-bold text-white mb-8">{editingMentor ? 'Edit Mentor' : 'Add New Mentor'}</h3>
                      <form onSubmit={handleMentorSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Full Name</label>
                            <input 
                              required
                              value={mentorFormData.name}
                              onChange={(e) => setMentorFormData({...mentorFormData, name: e.target.value})}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                              placeholder="Dr. Sarah Johnson"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Job Title</label>
                            <input 
                              required
                              value={mentorFormData.title}
                              onChange={(e) => setMentorFormData({...mentorFormData, title: e.target.value})}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                              placeholder="Principal AI Engineer"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Official Email</label>
                            <input 
                              required
                              type="email"
                              value={mentorFormData.email}
                              onChange={(e) => setMentorFormData({...mentorFormData, email: e.target.value})}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                              placeholder="mentor@company.com"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Company/Institution</label>
                            <input 
                              value={mentorFormData.company}
                              onChange={(e) => setMentorFormData({...mentorFormData, company: e.target.value})}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                              placeholder="OpenAI"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">LinkedIn URL</label>
                            <input 
                              value={mentorFormData.linkedin}
                              onChange={(e) => setMentorFormData({...mentorFormData, linkedin: e.target.value})}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                              placeholder="https://linkedin.com/in/..."
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Priority Rank (1 = First, 0 = Last)</label>
                            <input 
                              type="number"
                              value={mentorFormData.rank}
                              onChange={(e) => setMentorFormData({...mentorFormData, rank: parseInt(e.target.value) || 0})}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                              placeholder="0"
                            />
                          </div>
                        </div>

                        <div className="space-y-4">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 block">Mentor Identity Photo</label>
                          <div className="flex items-center gap-8">
                            <div className="w-32 h-32 rounded-[32px] overflow-hidden bg-black border-2 border-white/10 flex items-center justify-center relative group">
                              {mentorFormData.image ? (
                                <>
                                  <img src={mentorFormData.image} alt="Preview" className="w-full h-full object-cover" />
                                  <button 
                                    type="button"
                                    onClick={() => setMentorFormData({ ...mentorFormData, image: '' })}
                                    className="absolute inset-0 bg-red-500/80 items-center justify-center hidden group-hover:flex"
                                  >
                                    <X className="w-8 h-8 text-white" />
                                  </button>
                                </>
                              ) : (
                                <Camera className="w-8 h-8 text-slate-700" />
                              )}
                            </div>
                            <div className="flex-1">
                              <label className="cursor-pointer">
                                <input 
                                  type="file" 
                                  accept="image/*"
                                  className="hidden" 
                                  onChange={(e) => handleFileChange(e, 'mentor')}
                                />
                                <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all">
                                  <Upload className="w-4 h-4 text-blue-400" />
                                  <div className="text-left">
                                    <p className="text-xs font-bold uppercase tracking-widest">Upload Profile Photo</p>
                                    <p className="text-[10px] text-slate-500 font-medium">PNG, JPG or WEBP (Max 500KB)</p>
                                  </div>
                                </div>
                              </label>
                              {mentorFormData.image && (
                                <p className="mt-2 text-[9px] text-emerald-500 font-black uppercase tracking-widest flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3 h-3" /> Image Captured Successfully
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Professional Bio</label>
                          <textarea 
                            required
                            value={mentorFormData.description}
                            onChange={(e) => setMentorFormData({...mentorFormData, description: e.target.value})}
                            rows={4}
                            className="w-full bg-white/5 border border-white/10 rounded-3xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50 resize-none"
                            placeholder="Briefly describe the mentor's expertise and impact..."
                          />
                        </div>

                        <div className="flex gap-4 pt-4">
                          <button 
                            type="button"
                            onClick={() => setIsMentorModalOpen(false)}
                            className="flex-1 py-4 rounded-2xl bg-white/5 text-white font-black uppercase text-xs tracking-widest hover:bg-white/10"
                          >
                            Cancel
                          </button>
                          <button 
                            type="submit"
                            className="flex-2 py-4 rounded-2xl bg-blue-600 text-white font-black uppercase text-xs tracking-widest hover:bg-blue-500 shadow-xl"
                          >
                            {editingMentor ? 'Update Entity' : 'Publish Mentor'}
                          </button>
                        </div>
                      </form>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : activeTab === 'achievements' ? (
            <motion.div 
              key="achievements"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/5">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <Trophy className="w-6 h-6 text-blue-400" /> Manual Success Stories
                </h2>
                <button 
                  onClick={() => {
                    setEditingAchievement(null);
                    setAchievementFormData({ title: '', author: '', field: '', content: '', image: '', link: '' });
                    setIsAchievementModalOpen(true);
                  }}
                  className="px-6 py-3 rounded-2xl bg-blue-600 text-white font-black uppercase text-[10px] tracking-widest hover:bg-blue-500 shadow-xl flex items-center gap-2"
                >
                  <Newspaper className="w-4 h-4" /> Add Achievement
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {achievements.map(ach => (
                  <div key={ach.id} className="p-8 rounded-[40px] bg-white/5 border border-white/10 group hover:border-amber-500/30 transition-all">
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                        <Trophy className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-lg font-bold text-white">{ach.author}</h4>
                        <p className="text-[10px] text-slate-500 font-medium">{ach.field}</p>
                      </div>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-4 line-clamp-2">{ach.title}</h3>
                    <p className="text-sm text-slate-400 line-clamp-3 mb-6 italic">"{ach.content}"</p>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => {
                          setEditingAchievement(ach);
                          setAchievementFormData({ ...ach });
                          setIsAchievementModalOpen(true);
                        }}
                        className="flex-1 py-3 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest hover:bg-white/10"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDeleteAchievement(ach.id)}
                        className="flex-1 py-3 rounded-xl bg-red-500/10 border border-red-500/10 text-red-500 text-[10px] font-black uppercase tracking-widest hover:bg-red-500 hover:text-white"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Achievement Modal */}
              <AnimatePresence>
                {isAchievementModalOpen && (
                  <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setIsAchievementModalOpen(false)}
                      className="absolute inset-0 bg-[#020617]/80 backdrop-blur-xl"
                    />
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: 20 }}
                      className="relative w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-[40px] p-8 md:p-12 shadow-2xl overflow-y-auto max-h-[90vh]"
                    >
                      <h3 className="text-3xl font-bold text-white mb-8">{editingAchievement ? 'Edit Achievement' : 'Publish Achievement'}</h3>
                      <form onSubmit={handleAchievementSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Student Name</label>
                            <input 
                              required
                              value={achievementFormData.author}
                              onChange={(e) => setAchievementFormData({...achievementFormData, author: e.target.value})}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                              placeholder="Ananya Sharma"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Field/Domain</label>
                            <input 
                              required
                              value={achievementFormData.field}
                              onChange={(e) => setAchievementFormData({...achievementFormData, field: e.target.value})}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                              placeholder="AI Research"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Headline/Title</label>
                          <input 
                            required
                            value={achievementFormData.title}
                            onChange={(e) => setAchievementFormData({...achievementFormData, title: e.target.value})}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                            placeholder="Selected for Google Summer of Code '24"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Content/Summary</label>
                          <textarea 
                            required
                            value={achievementFormData.content}
                            onChange={(e) => setAchievementFormData({...achievementFormData, content: e.target.value})}
                            rows={4}
                            className="w-full bg-white/5 border border-white/10 rounded-3xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50 resize-none"
                            placeholder="Describe the achievement in detail..."
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Source URL (Optional)</label>
                            <input 
                              value={achievementFormData.link}
                              onChange={(e) => setAchievementFormData({...achievementFormData, link: e.target.value})}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50"
                              placeholder="https://news.com/..."
                            />
                          </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 block">Achievement Visual (Optional)</label>
                          <div className="flex items-center gap-6">
                            {achievementFormData.image && (
                              <div className="w-16 h-16 rounded-xl bg-black overflow-hidden border border-white/10">
                                <img src={achievementFormData.image} alt="Achievement" className="w-full h-full object-cover" />
                              </div>
                            )}
                            <label className="flex-1 cursor-pointer">
                              <input 
                                type="file" 
                                accept="image/*"
                                className="hidden" 
                                onChange={(e) => handleFileChange(e, 'achievement')}
                              />
                              <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all">
                                <ImageIcon className="w-4 h-4 text-amber-400" />
                                <div className="text-left">
                                  <p className="text-xs font-bold tracking-widest uppercase">{achievementFormData.image ? 'Change Media' : 'Attach visual proof'}</p>
                                  <p className="text-[9px] text-slate-600 font-medium">Visuals increase engagement by 40%</p>
                                </div>
                              </div>
                            </label>
                          </div>
                        </div>
                        </div>

                        <div className="flex gap-4 pt-4">
                          <button 
                            type="button"
                            onClick={() => setIsAchievementModalOpen(false)}
                            className="flex-1 py-4 rounded-2xl bg-white/5 text-white font-black uppercase text-xs tracking-widest hover:bg-white/10"
                          >
                            Cancel
                          </button>
                          <button 
                            type="submit"
                            className="flex-2 py-4 rounded-2xl bg-blue-600 text-white font-black uppercase text-xs tracking-widest hover:bg-blue-500 shadow-xl"
                          >
                            {editingAchievement ? 'Update Achievement' : 'Publish News'}
                          </button>
                        </div>
                      </form>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : activeTab === 'authorizations' ? (
            <motion.div
              key="authorizations"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6 md:space-y-10"
            >
              <div className="flex flex-wrap gap-4 p-2 bg-white/5 rounded-3xl border border-white/10">
                <button
                  onClick={() => setAuthSubTab('student')}
                  className={`flex-1 min-w-[120px] py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2 ${authSubTab === 'student' ? 'bg-emerald-600 text-white shadow-xl' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
                >
                  <GraduationCap className="w-4 h-4" /> Students
                </button>
                <button
                  onClick={() => setAuthSubTab('mentor')}
                  className={`flex-1 min-w-[120px] py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2 ${authSubTab === 'mentor' ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
                >
                  <UserCheck className="w-4 h-4" /> Mentors
                </button>
                <button
                  onClick={() => setAuthSubTab('recruiter')}
                  className={`flex-1 min-w-[120px] py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2 ${authSubTab === 'recruiter' ? 'bg-blue-600 text-white shadow-xl' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
                >
                  <Briefcase className="w-4 h-4" /> Recruiters
                </button>
              </div>

              <div className="bg-white/5 rounded-[32px] md:rounded-[40px] border border-white/10 p-5 md:p-12">
                {authSubTab === 'mentor' ? (
                  <div className="w-full">
                    <h2 className="text-2xl md:text-3xl font-bold mb-3 md:mb-4 flex items-center gap-3">
                      <UserCheck className="w-6 h-6 md:w-8 h-8 text-indigo-400" /> Mentor ID Governance
                    </h2>
                    <p className="text-slate-400 text-sm md:text-base mb-8 md:mb-10">Whitelist industry professionals by their email. Only authorized accounts can create mentor profiles.</p>

                    <div className="flex flex-col lg:flex-row gap-8 mb-12">
                       <form onSubmit={(e) => { e.preventDefault(); handleAddAuthorizedMentor(newMentorEmail); }} className="flex flex-col sm:flex-row gap-3 flex-1">
                         <div className="relative flex-1 group">
                           <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-blue-400" />
                           <input type="email" required value={newMentorEmail} onChange={(e) => setNewMentorEmail(e.target.value)} placeholder="mentor@industry.com" className="w-full bg-black/40 border border-white/10 rounded-xl md:rounded-2xl py-3.5 pl-12 pr-6 text-sm text-white outline-none focus:ring-2 focus:ring-blue-500/50" />
                         </div>
                         <button type="submit" className="px-6 py-3.5 rounded-xl md:rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase text-[10px] tracking-widest shadow-xl flex items-center justify-center gap-2">
                           <UserCheck className="w-4 h-4" /> Authorize Mentor
                         </button>
                       </form>
                       <div className="flex items-center gap-3">
                          <label className="cursor-pointer group">
                             <input type="file" accept=".csv,.xlsx,.xls" className="hidden" 
                               onChange={(e) => {
                                 const file = e.target.files?.[0];
                                 if (file) handleBulkUpload(file, 'mentor');
                                 e.target.value = '';
                               }} 
                             />
                             <div className="px-6 py-3.5 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 text-white font-black uppercase text-[10px] tracking-widest group-hover:bg-white/10 flex items-center justify-center gap-2 transition-all">
                                <FileUp className="w-4 h-4 text-indigo-400" /> Bulk Add
                             </div>
                          </label>
                       </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 mb-2">Authenticated Mentor Node Network</h3>
                      {authorizedMentors.length === 0 ? (
                        <div className="text-center py-20 bg-black/20 rounded-[32px] border border-dashed border-white/5">
                          <UserIcon className="w-12 h-12 text-slate-800 mx-auto mb-6" />
                          <p className="text-slate-600 text-sm font-medium">No whitelisted mentors found.</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-[32px] border border-white/10 bg-[#020617]/50 backdrop-blur-xl">
                          <table className="w-full text-left">
                            <thead className="bg-white/5 border-b border-white/10 whitespace-nowrap">
                              <tr>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Authorized Identity</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Origin Agent</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Timestamp</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {authorizedMentors.map((m) => (
                                <tr key={m.id} className="hover:bg-white/5">
                                  <td className="px-8 py-6 font-bold text-white">{m.email}</td>
                                  <td className="px-8 py-6 text-sm text-slate-500">{m.addedBy}</td>
                                  <td className="px-8 py-6 text-[10px] font-mono text-slate-600">{m.createdAt?.toDate ? new Date(m.createdAt.toDate()).toLocaleDateString() : 'Syncing'}</td>
                                  <td className="px-8 py-6 text-right">
                                    <button onClick={() => handleRevokeMentor(m.id)} className="px-4 py-2 rounded-xl bg-red-500/10 text-red-500 font-black uppercase text-[9px] tracking-widest hover:bg-red-500 hover:text-white">Revoke</button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                ) : authSubTab === 'recruiter' ? (
                  <div className="w-full">
                    <h2 className="text-2xl md:text-3xl font-bold mb-3 md:mb-4 flex items-center gap-3">
                      <Briefcase className="w-6 h-6 md:w-8 h-8 text-blue-400" /> Recruiter ID Governance
                    </h2>
                    <p className="text-slate-400 text-sm md:text-base mb-8 md:mb-10">Manage recruitment access. Only emails listed here can deploy job postings and access the Talent Pool.</p>

                    <div className="flex flex-col lg:flex-row gap-8 mb-12">
                       <form onSubmit={(e) => { e.preventDefault(); handleAddAuthorizedRecruiter(newRecruiterEmail); }} className="flex flex-col sm:flex-row gap-3 flex-1">
                         <div className="relative flex-1 group">
                           <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-blue-400" />
                           <input type="email" required value={newRecruiterEmail} onChange={(e) => setNewRecruiterEmail(e.target.value)} placeholder="recruiter@company.com" className="w-full bg-black/40 border border-white/10 rounded-xl md:rounded-2xl py-3.5 pl-12 pr-6 text-sm text-white outline-none focus:ring-2 focus:ring-blue-500/50" />
                         </div>
                         <button type="submit" className="px-6 py-3.5 rounded-xl md:rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-[10px] tracking-widest shadow-xl flex items-center justify-center gap-2">
                           <Briefcase className="w-4 h-4" /> Authorize Recruiter
                         </button>
                       </form>
                       <div className="flex items-center gap-3">
                          <label className="cursor-pointer group">
                             <input type="file" accept=".csv,.xlsx,.xls" className="hidden" 
                               onChange={(e) => {
                                 const file = e.target.files?.[0];
                                 if (file) handleBulkUpload(file, 'recruiter');
                                 e.target.value = '';
                               }} 
                             />
                             <div className="px-6 py-3.5 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 text-white font-black uppercase text-[10px] tracking-widest group-hover:bg-white/10 flex items-center justify-center gap-2 transition-all">
                                <FileUp className="w-4 h-4 text-blue-400" /> Bulk Add
                             </div>
                          </label>
                       </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 mb-2">Verified Talent Acquisitions</h3>
                      {authorizedRecruiters.length === 0 ? (
                        <div className="text-center py-20 bg-black/20 rounded-[32px] border border-dashed border-white/5">
                          <Briefcase className="w-12 h-12 text-slate-800 mx-auto mb-6" />
                          <p className="text-slate-600 text-sm font-medium">No whitelisted recruiters found.</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-[32px] border border-white/10 bg-[#020617]/50 backdrop-blur-xl">
                          <table className="w-full text-left">
                            <thead className="bg-white/5 border-b border-white/10 whitespace-nowrap">
                              <tr>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Authorized Email</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Added By</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Sync Date</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {authorizedRecruiters.map((r) => (
                                <tr key={r.id} className="hover:bg-white/5">
                                  <td className="px-8 py-6 font-bold text-white">{r.email}</td>
                                  <td className="px-8 py-6 text-sm text-slate-500">{r.addedBy}</td>
                                  <td className="px-8 py-6 text-[10px] font-mono text-slate-600">{r.createdAt?.toDate ? new Date(r.createdAt.toDate()).toLocaleDateString() : 'Active'}</td>
                                  <td className="px-8 py-6 text-right">
                                    <button onClick={() => handleRevokeRecruiter(r.id)} className="px-4 py-2 rounded-xl bg-red-500/10 text-red-500 font-black uppercase text-[9px] tracking-widest hover:bg-red-500 hover:text-white">Revoke</button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="w-full">
                    <h2 className="text-2xl md:text-3xl font-bold mb-3 md:mb-4 flex items-center gap-3">
                      <GraduationCap className="w-6 h-6 md:w-8 h-8 text-emerald-400" /> Student Matrix Governance
                    </h2>
                    <p className="text-slate-400 text-sm md:text-base mb-8 md:mb-10">Authorize student IDs for pre-vetted access. Useful for university-sponsored participants or early cohorts.</p>

                    <div className="flex flex-col lg:flex-row gap-8 mb-12">
                       <form onSubmit={(e) => { e.preventDefault(); handleAddAuthorizedStudent(newStudentEmail); }} className="flex flex-col sm:flex-row gap-3 flex-1">
                         <div className="relative flex-1 group">
                           <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-blue-400" />
                           <input type="email" required value={newStudentEmail} onChange={(e) => setNewStudentEmail(e.target.value)} placeholder="student@university.edu" className="w-full bg-black/40 border border-white/10 rounded-xl md:rounded-2xl py-3.5 pl-12 pr-6 text-sm text-white outline-none focus:ring-2 focus:ring-blue-500/50" />
                         </div>
                         <button type="submit" className="px-6 py-3.5 rounded-xl md:rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase text-[10px] tracking-widest shadow-xl flex items-center justify-center gap-2">
                           <ShieldCheck className="w-4 h-4" /> Authorize Student
                         </button>
                       </form>
                       <div className="flex items-center gap-3">
                          <label className="cursor-pointer group">
                             <input type="file" accept=".csv,.xlsx,.xls" className="hidden" 
                               onChange={(e) => {
                                 const file = e.target.files?.[0];
                                 if (file) handleBulkUpload(file, 'student');
                                 e.target.value = '';
                               }} 
                             />
                             <div className="px-6 py-3.5 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 text-white font-black uppercase text-[10px] tracking-widest group-hover:bg-white/10 flex items-center justify-center gap-2 transition-all">
                                <FileUp className="w-4 h-4 text-emerald-400" /> Bulk Add
                             </div>
                          </label>
                       </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 mb-2">Authenticated Talent Base</h3>
                      {authorizedStudents.length === 0 ? (
                        <div className="text-center py-20 bg-black/20 rounded-[32px] border border-dashed border-white/5">
                          <GraduationCap className="w-12 h-12 text-slate-800 mx-auto mb-6" />
                          <p className="text-slate-600 text-sm font-medium">No whitelisted students on record.</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-[32px] border border-white/10 bg-[#020617]/50 backdrop-blur-xl">
                          <table className="w-full text-left">
                            <thead className="bg-white/5 border-b border-white/10 whitespace-nowrap">
                              <tr>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Student Email</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Origin</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">Added Date</th>
                                <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {authorizedStudents.map((s) => (
                                <tr key={s.id} className="hover:bg-white/5">
                                  <td className="px-8 py-6 font-bold text-white">{s.email}</td>
                                  <td className="px-8 py-6 text-sm text-slate-500">{s.addedBy}</td>
                                  <td className="px-8 py-6 text-[10px] font-mono text-slate-600">{s.createdAt?.toDate ? new Date(s.createdAt.toDate()).toLocaleDateString() : 'Active'}</td>
                                  <td className="px-8 py-6 text-right">
                                    <button onClick={() => handleRevokeStudent(s.id)} className="px-4 py-2 rounded-xl bg-red-500/10 text-red-500 font-black uppercase text-[9px] tracking-widest hover:bg-red-500 hover:text-white">Revoke</button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ) : activeTab === 'admin-team' ? (
            <motion.div
              key="admin-team"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6 md:space-y-12"
            >
              <div className="bg-white/5 rounded-[32px] md:rounded-[40px] border border-white/10 p-5 md:p-12">
                <div className="w-full">
                  <h2 className="text-2xl md:text-3xl font-bold mb-3 md:mb-4 flex items-center gap-3">
                    <Users className="w-6 h-6 md:w-8 h-8 text-blue-400" /> Authorized Admin Whitelist
                  </h2>
                  <p className="text-slate-400 text-sm md:text-base mb-8 md:mb-10">Only email addresses listed here can access the Bridgelyn Admin Portal.</p>

                  <form onSubmit={handleAddAdmin} className="flex flex-col sm:flex-row gap-3 mb-10 md:mb-12 max-w-2xl">
                    <div className="relative flex-1 group">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-blue-400 transition-colors" />
                      <input 
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="admin@bridgelyn.com"
                        className="w-full bg-black/40 border border-white/10 rounded-xl md:rounded-2xl py-3.5 pl-12 pr-6 text-sm text-white outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
                      />
                    </div>
                    <button 
                      type="submit"
                      disabled={isAdminAdding}
                      className="px-6 py-3.5 rounded-xl md:rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-[10px] tracking-widest shadow-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      {isAdminAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                      Authorize
                    </button>
                  </form>

                  <div className="space-y-4">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 mb-2">Active Administrative Staff</h3>
                    
                    {authorizedAdmins.length === 0 ? (
                      <div className="text-center py-24 bg-black/20 rounded-[32px] border border-dashed border-white/5">
                        <UserIcon className="w-12 h-12 text-slate-800 mx-auto mb-6" />
                        <p className="text-slate-600 text-sm font-medium">No system administrators detected.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto -mx-5 md:mx-0 rounded-[32px] md:rounded-[40px] border border-white/10 bg-[#020617]/50 backdrop-blur-xl">
                        <table className="w-full text-left border-collapse min-w-[950px]">
                          <thead>
                            <tr className="border-b border-white/10 bg-white/5">
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] min-w-[350px]">Administrator Identity</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Matrix Status</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Assignment Context</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-right">Access Controls</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {authorizedAdmins.map((admin) => (
                              <tr key={admin.id} className="group hover:bg-white/5 transition-all">
                                <td className="px-10 py-10">
                                  <div className="flex items-center gap-6">
                                    <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/10 group-hover:scale-110 transition-transform relative">
                                      <Mail className="w-8 h-8" />
                                      <div className="absolute -top-2 -right-2 bg-blue-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full border border-white/10 shadow-lg">
                                        R: {admin.rank || 0}
                                      </div>
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-bold text-white text-xl tracking-tight mb-1 truncate">{admin.email}</p>
                                      <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest ont-mono">Core Protocol Access</p>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-10 py-10">
                                  <div className="space-y-1.5">
                                    <div className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em]">Priority Matrix</div>
                                    <button 
                                      onClick={async () => {
                                        const newRank = prompt('Enter new rank for this admin (higher = first):', admin.rank || 0);
                                        if (newRank !== null) {
                                          try {
                                            await updateDoc(doc(db, 'authorized_admins', admin.id), { rank: parseInt(newRank) || 0 });
                                            setUiNotification({ message: 'Admin rank updated.', type: 'success' });
                                          } catch (err) {
                                            handleFirestoreError(err, OperationType.UPDATE, 'authorized_admins');
                                          }
                                        }
                                      }}
                                      className="flex items-center gap-2 text-blue-400 hover:text-white transition-colors text-[10px] font-black uppercase tracking-widest"
                                    >
                                      <Zap className="w-3.5 h-3.5" />
                                      Adjust Priority
                                    </button>
                                  </div>
                                </td>
                                <td className="px-10 py-10">
                                  <div className="space-y-1.5">
                                    <div className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em]">Origin Agent</div>
                                    <div className="flex items-center gap-2">
                                      <ShieldCheck className="w-3.5 h-3.5 text-blue-500/50" />
                                      <span className="text-xs text-slate-400 font-medium whitespace-nowrap">{admin.addedBy}</span>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-10 py-10 text-right">
                                  {admin.id === auth.currentUser?.email?.toLowerCase() ? (
                                    <span className="px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] font-black uppercase tracking-widest">Self Node</span>
                                  ) : (
                                    <button 
                                      onClick={() => handleRevokeAdmin(admin.id)}
                                      className="px-6 py-3 rounded-2xl bg-red-500/10 border border-red-500/10 text-red-500 font-black uppercase text-[10px] tracking-widest hover:bg-red-500 hover:text-white transition-all shadow-xl shadow-red-500/5"
                                    >
                                      Revoke
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-amber-500/5 border border-amber-500/20 rounded-[32px] md:rounded-[40px] p-6 md:p-12">
                <div className="flex items-start gap-4 md:gap-6">
                  <div className="w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-400 flex-shrink-0">
                    <ShieldAlert className="w-5 h-5 md:w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="text-lg md:text-xl font-bold text-amber-400 mb-1 md:mb-2">Security Protocol</h4>
                    <p className="text-slate-400 text-xs md:text-sm leading-relaxed">Admin authorization grants full portal access. Only add verified personnel. Revocation is immediate.</p>
                  </div>
                </div>
              </div>
            </motion.div>

          ) : activeTab === 'system' ? (
            <motion.div
              key="system"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6 md:space-y-12"
            >
              <div className="bg-white/5 rounded-[32px] md:rounded-[40px] border border-white/10 p-5 md:p-12 w-full">
                <div className="w-full">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8 pb-6 border-b border-white/5">
                    <div>
                      <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3 text-white">
                        <Settings className="w-6 h-6 md:w-8 h-8 text-blue-400" /> PostgreSQL Node & Growth Metrics
                      </h2>
                      <p className="text-slate-400 text-sm md:text-base mt-2">
                        Real-time telemetry of daily student vs. recruiter signup vectors compiled dynamically from Google Cloud SQL database state.
                      </p>
                    </div>
                  </div>

                  {/* Operational indicators / stats widget */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10 w-full">
                    <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-2">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Aggregate Students (14D)</p>
                      <h3 className="text-3xl font-bold text-blue-400">
                        {signupStats.reduce((sum, item) => sum + (item.students || 0), 0)}
                      </h3>
                      <p className="text-xs text-slate-400">Signed up via PostgreSQL</p>
                    </div>
                    <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-2">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Aggregate Recruiters (14D)</p>
                      <h3 className="text-3xl font-bold text-emerald-400">
                        {signupStats.reduce((sum, item) => sum + (item.recruiters || 0), 0)}
                      </h3>
                      <p className="text-xs text-slate-400">Signed up via PostgreSQL</p>
                    </div>
                    <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-2">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Active Nodes (14D)</p>
                      <h3 className="text-3xl font-bold text-white">
                        {signupStats.reduce((sum, item) => sum + (item.students || 0) + (item.recruiters || 0), 0)}
                      </h3>
                      <p className="text-xs text-indigo-400 font-medium">Accumulative system expansion</p>
                    </div>
                    <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-2">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Student / Recruiter Ratio</p>
                      <h3 className="text-3xl font-bold text-amber-500">
                        {(() => {
                          const studentsAmt = signupStats.reduce((sum, item) => sum + (item.students || 0), 0);
                          const recruitersAmt = signupStats.reduce((sum, item) => sum + (item.recruiters || 0), 0);
                          return recruitersAmt > 0 ? (studentsAmt / recruitersAmt).toFixed(1) : studentsAmt;
                        })()}:1
                      </h3>
                      <p className="text-xs text-slate-400">Higher ratio denotes talent density</p>
                    </div>
                  </div>

                  {/* Recharts interactive Line Chart */}
                  <div className="p-6 md:p-8 rounded-[32px] bg-black/40 border border-white/5 mb-10 overflow-hidden w-full">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                      <div>
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-blue-400" /> Daily Signup Growth Curve (Last 14 Days)
                        </h3>
                        <p className="text-xs text-slate-400">Normalized date values matched to UTC timezone</p>
                      </div>
                      <div className="flex items-center gap-4 text-xs font-semibold">
                        <span className="flex items-center gap-2 text-blue-400">
                          <span className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" /> Students
                        </span>
                        <span className="flex items-center gap-2 text-emerald-400">
                          <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" /> Recruiters
                        </span>
                      </div>
                    </div>

                    {loadingStats ? (
                      <div className="h-[380px] w-full flex items-center justify-center">
                        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
                      </div>
                    ) : signupStats.length === 0 ? (
                      <div className="h-[380px] w-full flex items-center justify-center text-slate-500 border border-dashed border-white/5 rounded-2xl">
                        No telemetry logs available on chart.
                      </div>
                    ) : (
                      <div className="h-[380px] w-full text-xs font-mono relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={signupStats}
                            margin={{ top: 20, right: 30, left: -20, bottom: 5 }}
                          >
                            <defs>
                              <linearGradient id="studentsGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                              </linearGradient>
                              <linearGradient id="recruitersGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                            <XAxis 
                              dataKey="signup_date" 
                              stroke="#64748b" 
                              tickLine={false}
                              axisLine={false}
                              dy={10}
                              tickFormatter={(str) => {
                                try {
                                  const parts = str.split('-');
                                  return `${parts[2] || parts[0]}/${parts[1] || ''}`;
                                } catch (_) {
                                  return str;
                                }
                              }}
                            />
                            <YAxis 
                              stroke="#64748b" 
                              tickLine={false}
                              axisLine={false}
                              dx={-10}
                            />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: '#0f172a', 
                                border: '1px solid rgba(255, 255, 255, 0.1)', 
                                borderRadius: '16px',
                                boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.5)'
                              }}
                              labelStyle={{ color: '#94a3b8', fontWeight: 'bold' }}
                              itemStyle={{ fontWeight: '600' }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="students" 
                              name="Students"
                              stroke="#3b82f6" 
                              strokeWidth={3}
                              dot={{ r: 4, stroke: "#3b82f6", strokeWidth: 2, fill: "#0f172a" }}
                              activeDot={{ r: 6, fill: "#3b82f6" }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="recruiters" 
                              name="Recruiters"
                              stroke="#10b981" 
                              strokeWidth={3}
                              dot={{ r: 4, stroke: "#10b981", strokeWidth: 2, fill: "#0f172a" }}
                              activeDot={{ r: 6, fill: "#10b981" }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>

                  {/* Tabulated chronological log */}
                  <div className="space-y-4 w-full">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 mb-2">Raw Telemetry signup log (14D)</h3>
                    <div className="overflow-x-auto rounded-[32px] border border-white/10 bg-[#020617]/50 backdrop-blur-xl w-full">
                      <table className="w-full text-left border-collapse min-w-[600px]">
                        <thead>
                          <tr className="border-b border-white/10 bg-white/5">
                            <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Sign-up Date</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Student Signups</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Recruiter Signups</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Daily Total Node Signup</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-sm">
                          {signupStats.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-8 py-10 text-center text-slate-500">No log entries found</td>
                            </tr>
                          ) : (
                            [...signupStats].reverse().map((item, idx) => (
                              <tr key={item.signup_date || idx} className="hover:bg-white/5 transition-all">
                                <td className="px-8 py-4 font-mono font-bold text-white">{item.signup_date || 'N/A'}</td>
                                <td className="px-8 py-4 text-blue-400 font-bold">{item.students || 0}</td>
                                <td className="px-8 py-4 text-emerald-400 font-bold">{item.recruiters || 0}</td>
                                <td className="px-8 py-4 text-white hover:text-indigo-400 transition-colors font-bold">{(item.students || 0) + (item.recruiters || 0)}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

          ) : activeTab === 'attendance' ? (
            <motion.div
              key="attendance"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6 md:space-y-12"
            >
              <div className="bg-white/5 rounded-[32px] md:rounded-[40px] border border-white/10 p-5 md:p-12">
                <div className="w-full">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8 pb-6 border-b border-white/5">
                    <div>
                      <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3 text-white">
                        <Clock className="w-6 h-6 md:w-8 h-8 text-indigo-400" /> Session Attendance Tracker & Logs
                      </h2>
                      <p className="text-slate-400 text-sm md:text-base mt-2">
                        Real-time system diagnostics tracking all student, recruiter, and administrator access timelines, email IDs, and designations.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        onClick={handleExcelExport}
                        className="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase text-[10px] tracking-widest shadow-lg flex items-center gap-2 cursor-pointer transition-all border border-indigo-500/30"
                      >
                        <FileUp className="w-4 h-4" /> Export logs excel
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 mb-2">Live Access timeline ({attendanceRecords.length})</h3>
                    {attendanceRecords.length === 0 ? (
                      <div className="text-center py-24 bg-black/20 rounded-[32px] border border-dashed border-white/5">
                        <Clock className="w-12 h-12 text-slate-800 mx-auto mb-6 animate-pulse" />
                        <p className="text-slate-500 text-sm font-medium">No live user session logs detected on record yet.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto -mx-5 md:mx-0 rounded-[32px] md:rounded-[40px] border border-white/10 bg-[#020617]/50 backdrop-blur-xl">
                        <table className="w-full text-left border-collapse min-w-[950px]">
                          <thead>
                            <tr className="border-b border-white/10 bg-white/5">
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">User Email Address</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Captured Designation</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Full Registered Name</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Session Entry Time</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Session Exit Time</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-right">Live Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {attendanceRecords.map((rec, index) => {
                              const exitDate = rec.exitTime ? new Date(rec.exitTime) : null;
                              const entryDate = rec.entryTime ? new Date(rec.entryTime) : null;
                              let durationStr = 'Active Now';
                              if (entryDate && exitDate) {
                                const diffMs = exitDate.getTime() - entryDate.getTime();
                                const diffMin = Math.floor(diffMs / 60000);
                                const diffSec = Math.floor((diffMs % 60000) / 1000);
                                durationStr = `${diffMin}m ${diffSec}s`;
                              }
                              
                              const roleColors: Record<string, string> = {
                                student: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
                                recruiter: 'bg-blue-500/10 text-blue-400 border-blue-500/25',
                                mentor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25',
                                admin: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
                                super_admin: 'bg-red-500/10 text-red-500 border-red-500/25',
                              };

                              const badgeColor = roleColors[rec.role || 'student'] || roleColors.student;

                              return (
                                <tr key={rec.id ? `${rec.id}-${index}` : index} className="group hover:bg-white/5 transition-all">
                                  <td className="px-10 py-8">
                                    <div className="flex items-center gap-4">
                                      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-300 border border-indigo-500/10">
                                        <Mail className="w-5 h-5" />
                                      </div>
                                      <p className="font-bold text-white text-base tracking-tight truncate">{rec.email || 'N/A'}</p>
                                    </div>
                                  </td>
                                  <td className="px-10 py-8">
                                    <span className={`px-3 py-1 rounded-full border text-[9px] font-black uppercase tracking-wider ${badgeColor}`}>
                                      {rec.role || 'student'}
                                    </span>
                                  </td>
                                  <td className="px-10 py-8 font-medium text-slate-300 text-sm whitespace-nowrap">{rec.displayName || 'Anonymous'}</td>
                                  <td className="px-10 py-8 text-[11px] font-mono text-slate-400 whitespace-nowrap">{rec.entryTime ? new Date(rec.entryTime).toLocaleString() : 'N/A'}</td>
                                  <td className="px-10 py-8 text-[11px] font-mono text-slate-400 whitespace-nowrap">{rec.exitTime ? new Date(rec.exitTime).toLocaleString() : <span className="text-emerald-400 font-semibold italic">Ongoing Active Session</span>}</td>
                                  <td className="px-10 py-8 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-2">
                                      {rec.exitTime ? (
                                        <>
                                          <div className="w-1.5 h-1.5 rounded-full bg-slate-500"></div>
                                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{durationStr}</span>
                                        </>
                                      ) : (
                                        <>
                                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                                          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">{durationStr}</span>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

          ) : (
            <motion.div 
              key="system"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AdminPortal />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Application Detail Modal */}
        <AnimatePresence>
          {selectedApp && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 sm:p-12">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedApp(null)}
                className="absolute inset-0 bg-[#020617]/80 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-[40px] p-8 md:p-12 shadow-2xl overflow-y-auto max-h-[90vh]"
              >
                <div className="flex items-center justify-between mb-8">
                   <div>
                     <h3 className="text-3xl font-bold text-white mb-1">Application Details</h3>
                     <p className="text-xs text-slate-500 font-black uppercase tracking-widest">{selectedApp.type} Identity Profile</p>
                   </div>
                   <button 
                     onClick={() => setSelectedApp(null)}
                     className="p-3 rounded-2xl bg-white/5 text-slate-500 hover:text-white transition-all"
                   >
                     <X className="w-6 h-6" />
                   </button>
                </div>

                <div className="space-y-8">
                  <div className="flex items-center gap-6 p-6 rounded-[32px] bg-white/5 border border-white/10">
                    <div className="w-24 h-24 rounded-3xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 overflow-hidden">
                      {selectedApp.photoURL ? (
                        <img src={selectedApp.photoURL} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <UserIcon className="w-10 h-10" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-2xl font-bold text-white">{selectedApp.fullName || selectedApp.name}</h4>
                      <p className="text-indigo-400 font-bold uppercase tracking-tight">{selectedApp.designation}</p>
                      <p className="text-slate-500 text-sm font-medium">{selectedApp.company || selectedApp.companyName}</p>
                    </div>
                  </div>

                  {selectedApp.aiScore && (
                    <div className="p-6 rounded-[32px] bg-indigo-500/5 border border-indigo-500/20 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-indigo-400" />
                          <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">AI Agent Analysis</span>
                        </div>
                        <span className="text-2xl font-black text-white">{selectedApp.aiScore}%</span>
                      </div>
                      <p className="text-sm text-slate-300 italic leading-relaxed">"{selectedApp.aiReasoning}"</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Official Email</p>
                        <p className="text-white font-medium">{selectedApp.officialEmail || selectedApp.email}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Phone Number</p>
                        <p className="text-white font-medium">{selectedApp.phone || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Experience</p>
                        <p className="text-white font-medium">{selectedApp.experience} Years</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Location</p>
                        <p className="text-white font-medium">{selectedApp.location || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">LinkedIn Profile</p>
                    <a 
                      href={selectedApp.linkedin} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-blue-400 hover:underline inline-flex items-center gap-2 font-bold break-all"
                    >
                      {selectedApp.linkedin} <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div>
                     <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Domain/Specialization</p>
                     <div className="flex flex-wrap gap-2">
                        {(selectedApp.specialization || selectedApp.expertise || []).length > 0 ? (
                          (selectedApp.specialization || selectedApp.expertise).map((s: string) => (
                            <span key={s} className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-bold border border-blue-500/10">{s}</span>
                          ))
                        ) : (
                          <span className="text-slate-400 text-sm">Not specified</span>
                        )}
                     </div>
                  </div>

                  {selectedApp.status === 'pending' && (
                    <div className="flex gap-4 pt-6">
                      <button 
                        onClick={() => {
                          if (selectedApp.type === 'mentor') {
                            handleMentorAction(selectedApp.id, 'approved', selectedApp.officialEmail || selectedApp.email, selectedApp.userId);
                          } else {
                            handleRecruiterAction(selectedApp.id, 'approved', selectedApp.officialEmail || selectedApp.email, selectedApp.userId);
                          }
                          setSelectedApp(null);
                        }}
                        className="flex-1 py-4 rounded-2xl bg-emerald-600 text-white font-black uppercase text-xs tracking-widest hover:bg-emerald-500 transition-all shadow-xl shadow-emerald-500/10"
                      >
                        Accept Entity
                      </button>
                      <button 
                         onClick={() => {
                          if (selectedApp.type === 'mentor') {
                            handleMentorAction(selectedApp.id, 'rejected', selectedApp.officialEmail || selectedApp.email, selectedApp.userId);
                          } else {
                            handleRecruiterAction(selectedApp.id, 'rejected', selectedApp.officialEmail || selectedApp.email, selectedApp.userId);
                          }
                          setSelectedApp(null);
                        }}
                        className="flex-1 py-4 rounded-2xl bg-red-600 text-white font-black uppercase text-xs tracking-widest hover:bg-red-500 transition-all shadow-xl shadow-red-500/10"
                      >
                        Decline Application
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
