import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot, DocumentData, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../firebase';
import { ADMIN_EMAIL } from '../services/emailService';

interface UserContextType {
  user: FirebaseUser | null | undefined;
  loading: boolean;
  userData: DocumentData | null;
  profileData: DocumentData | null;
  isAdminWhitelisted: boolean;
  isMentorAuthorized: boolean;
  isRecruiterAuthorized: boolean;
  isStudentAuthorized: boolean;
  isAuthLoaded: boolean;
  isProfileComplete: boolean;
  isSpecialAdmin: boolean;
  isAdminRole: boolean;
  isQuotaExceeded: boolean;
  setIsQuotaExceeded: (val: boolean) => void;
  quotaError: string | null;
  authError: Error | undefined;
  isInitialized: boolean;
  applicationStatus: 'pending' | 'reviewing' | 'approved' | 'rejected' | null;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, loading, authError] = useAuthState(auth);
  const [userData, setUserData] = useState<DocumentData | null>(() => {
    const saved = localStorage.getItem('last_user_data');
    return saved ? JSON.parse(saved) : null;
  });
  const [profileData, setProfileData] = useState<DocumentData | null>(() => {
    const saved = localStorage.getItem('last_profile_data');
    return saved ? JSON.parse(saved) : null;
  });
  const [isAdminWhitelisted, setIsAdminWhitelisted] = useState<boolean>(() => {
    return localStorage.getItem('is_admin_whitelisted') === 'true';
  });
  const [isMentorAuthorized, setIsMentorAuthorized] = useState<boolean>(() => {
    return localStorage.getItem('is_mentor_authorized') === 'true';
  });
  const [isRecruiterAuthorized, setIsRecruiterAuthorized] = useState<boolean>(() => {
    return localStorage.getItem('is_recruiter_authorized') === 'true';
  });
  const [isStudentAuthorized, setIsStudentAuthorized] = useState<boolean>(() => {
    return localStorage.getItem('is_student_authorized') === 'true';
  });
  const [isQuotaExceeded, setIsQuotaExceeded] = useState(false);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [isAuthLoaded, setIsAuthLoaded] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const handleQuota = (e: any) => {
      setIsQuotaExceeded(true);
      setQuotaError(e.detail?.error || "Firestore Quota Exceeded");
    };
    window.addEventListener('firestore-quota-exceeded', handleQuota);
    return () => window.removeEventListener('firestore-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setUserData(null);
      setProfileData(null);
      setIsAdminWhitelisted(false);
      setIsMentorAuthorized(false);
      setIsRecruiterAuthorized(false);
      setIsStudentAuthorized(false);
      setIsAuthLoaded(true);
      setIsInitialized(true);
      return;
    }

    const email = user.email?.toLowerCase() || 'none';
    let loadedCount = 0;
    const TOTAL_LISTENERS = 6; // admins, mentors, recruiters, students, user doc, profile doc
    
    const checkLoaded = () => {
      loadedCount++;
      // We must wait for ALL relevant listeners to avoid race conditions 
      // where isAuthLoaded is true but authorization status hasn't arrived.
      if (loadedCount >= TOTAL_LISTENERS) { 
        setIsAuthLoaded(true);
        setIsInitialized(true);
      }
    };

    // 1. Whitelist Listeners
    const unsubWhitelist = onSnapshot(doc(db, 'authorized_admins', email), (snap) => {
      const isWhite = snap.exists();
      setIsAdminWhitelisted(isWhite);
      localStorage.setItem('is_admin_whitelisted', String(isWhite));
      checkLoaded();
    }, (err) => {
      checkLoaded();
      if (err.message.toLowerCase().includes('quota') || err.message.toLowerCase().includes('resource-exhausted')) {
        setIsQuotaExceeded(true);
      }
    });

    const unsubMentorWhite = onSnapshot(doc(db, 'authorized_mentors', email), (snap) => {
      const isAuth = snap.exists();
      setIsMentorAuthorized(isAuth);
      localStorage.setItem('is_mentor_authorized', String(isAuth));
      checkLoaded();
    }, (err) => {
      checkLoaded();
      if (err.message.toLowerCase().includes('quota') || err.message.toLowerCase().includes('resource-exhausted')) {
        setIsQuotaExceeded(true);
      }
    });

    const unsubRecruiterWhite = onSnapshot(doc(db, 'authorized_recruiters', email), (snap) => {
      const isAuth = snap.exists();
      setIsRecruiterAuthorized(isAuth);
      localStorage.setItem('is_recruiter_authorized', String(isAuth));
      checkLoaded();
    }, (err) => {
      checkLoaded();
      if (err.message.toLowerCase().includes('quota') || err.message.toLowerCase().includes('resource-exhausted')) {
        setIsQuotaExceeded(true);
      }
    });

    const unsubStudentWhite = onSnapshot(doc(db, 'authorized_students', email), (snap) => {
      const isAuth = snap.exists();
      setIsStudentAuthorized(isAuth);
      localStorage.setItem('is_student_authorized', String(isAuth));
      checkLoaded();
    }, (err) => {
      checkLoaded();
      if (err.message.toLowerCase().includes('quota') || err.message.toLowerCase().includes('resource-exhausted')) {
        setIsQuotaExceeded(true);
      }
    });

    // 2. User Data Listener
    const unsubUser = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setUserData(data);
        localStorage.setItem('last_user_data', JSON.stringify(data));
        
        // Update online status if needed
        if (data.status !== 'online') {
          updateDoc(doc(db, 'users', user.uid), {
            status: 'online',
            lastActive: serverTimestamp()
          }).catch(() => {});
        }
      }
      checkLoaded();
    }, (err) => {
      checkLoaded();
      if (err.message.toLowerCase().includes('quota') || err.message.toLowerCase().includes('resource-exhausted')) {
        setIsQuotaExceeded(true);
      }
    });

    // 3. Profile Data Listener
    const unsubProfile = onSnapshot(doc(db, 'profiles', user.uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setProfileData(data);
        localStorage.setItem('last_profile_data', JSON.stringify(data));
      }
      checkLoaded();
    }, (err) => {
      checkLoaded();
      if (err.message.toLowerCase().includes('quota') || err.message.toLowerCase().includes('resource-exhausted')) {
        setIsQuotaExceeded(true);
      }
    });

    return () => {
      unsubWhitelist();
      unsubMentorWhite();
      unsubRecruiterWhite();
      unsubStudentWhite();
      unsubUser();
      unsubProfile();
    };
  }, [user, loading]);

  const isProfileComplete = !!(profileData?.name && profileData?.personalEmail && profileData?.phoneNumber && profileData?.role);
  
  const isSpecialAdmin = 
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() || 
    user?.email?.toLowerCase() === 'jeriljoyjoseph2000@gmail.com' || 
    user?.email?.toLowerCase() === 'adminbridgelyn@gmail.com' ||
    user?.email?.toLowerCase() === 'vuegenixtech@gmail.com' ||
    isAdminWhitelisted;

  const isAdminRole = userData?.role === 'admin' || userData?.role === 'super_admin' || userData?.role === 'editor';
  
  const applicationStatus = userData?.approvalStatus || (userData?.role === 'student' ? 'approved' : 'pending');

  return (
    <UserContext.Provider value={{ 
      user, 
      loading, 
      userData, 
      profileData, 
      isAdminWhitelisted, 
      isMentorAuthorized,
      isRecruiterAuthorized,
      isStudentAuthorized,
      isAuthLoaded,
      isProfileComplete,
      isSpecialAdmin,
      isAdminRole,
      isQuotaExceeded,
      setIsQuotaExceeded,
      quotaError,
      authError,
      isInitialized,
      applicationStatus
    }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
