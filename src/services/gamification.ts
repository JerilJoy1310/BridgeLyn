import { db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, increment, serverTimestamp, arrayUnion } from 'firebase/firestore';

export const XP_VALUES = {
  PROFILE_COMPLETION: 500,
  ADD_PROJECT: 300,
  MENTOR_CONNECT: 200,
  DAILY_USAGE: 50,
  SECTION_EXPLORE: 25,
  EVENT_PARTICIPATION: 400,
  PROFILE_ADVANCED: 750,
  SUBMIT_APPLICATION: 150,
  FEEDBACK_RECEIVED: 450
};

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
}

export const BADGES: Record<string, Badge> = {
  PIONEER: { id: 'pioneer', title: 'Early Pioneer', description: 'One of the first 100 students on Bridgelyn.', icon: 'Zap', color: 'yellow' },
  PROJECT_MASTER: { id: 'project_master', title: 'Project Master', description: 'Showcased 5+ high-quality projects.', icon: 'Briefcase', color: 'blue' },
  SOCIAL_BRIDGE: { id: 'social_bridge', title: 'Social Bridge', description: 'Connected with 3+ industry mentors.', icon: 'Users', color: 'indigo' },
  TECH_WIZARD: { id: 'tech_wizard', title: 'Tech Wizard', description: 'Maintains a CGPA above 9.0.', icon: 'BrainCircuit', color: 'fuchsia' },
  MENTOR_FAVORITE: { id: 'mentor_favorite', title: 'Mentor Favorite', description: 'Received outstanding feedback from industry mentors.', icon: 'Heart', color: 'rose' },
  TALENT_CORE: { id: 'talent_core', title: 'Talent Core', description: 'Achieved an AI score above 85.', icon: 'ShieldCheck', color: 'emerald' }
};

export const awardXP = async (userId: string, amount: number, reason: string) => {
  const userRef = doc(db, 'gamification', userId);
  const userDoc = await getDoc(userRef);
  
  // Try to fetch current user info from the 'users' collection to keep gamification doc synced for leaderboard
  let userInfo = {};
  try {
    const mainUserDoc = await getDoc(doc(db, 'users', userId));
    if (mainUserDoc.exists()) {
      const uData = mainUserDoc.data();
      userInfo = {
        name: uData.displayName || 'Anonymous User',
        photoURL: uData.photoURL || '',
        role: uData.role || 'student'
      };
    }
  } catch (e) {
    console.error("Error fetching user info for gamification sync:", e);
  }

  if (!userDoc.exists()) {
    // Initialize user gamification data
    await setDoc(userRef, {
      xp: amount,
      level: 1,
      ...userInfo,
      history: [{
        amount,
        reason,
        timestamp: new Date()
      }],
      badges: [],
      lastActive: serverTimestamp()
    });
    return { levelUp: false, badgeAwarded: null };
  } else {
    // Update existing user data
    const data = userDoc.data();
    const currentXP = data.xp || 0;
    const currentBadges = data.badges || [];
    const newXP = currentXP + amount;
    // Level 1: 0-999
    // Level 2: 1000-1999
    // ...
    // Level 10: 9000-10000 (capped at 10)
    const calculatedLevel = Math.floor(newXP / 1000) + 1;
    const newLevel = Math.min(10, calculatedLevel);
    const oldLevel = data.level || 1;
    
    // Mentor Assignment Eligibility Constant
    const MENTOR_LEVEL_THRESHOLD = 8;
    
    let badgeAwarded: Badge | null = null;
    
    // Check for badges (Example logic)
    if (newLevel >= 5 && !currentBadges.includes('talent_core')) {
      badgeAwarded = BADGES.TALENT_CORE;
    }

    await updateDoc(userRef, {
      xp: increment(amount),
      level: newLevel,
      isMentorEligible: newLevel >= MENTOR_LEVEL_THRESHOLD,
      ...userInfo, // Sync user info on every XP award to keep leaderboard fresh
      badges: badgeAwarded ? arrayUnion(badgeAwarded.id) : currentBadges,
      history: arrayUnion({
        amount,
        reason,
        timestamp: new Date()
      }),
      lastActive: serverTimestamp()
    });

    return { 
      levelUp: newLevel > oldLevel, 
      newLevel,
      badgeAwarded 
    };
  }
};

export const getUserGamification = async (userId: string) => {
  const userRef = doc(db, 'gamification', userId);
  const userDoc = await getDoc(userRef);
  return userDoc.exists() ? userDoc.data() : null;
};
