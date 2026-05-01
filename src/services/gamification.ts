import { db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, increment, serverTimestamp, arrayUnion } from 'firebase/firestore';

export const XP_VALUES = {
  PROFILE_COMPLETION: 500,
  ADD_PROJECT: 300,
  MENTOR_CONNECT: 200,
  DAILY_USAGE: 50,
  SECTION_EXPLORE: 25,
  EVENT_PARTICIPATION: 400,
  PROFILE_ADVANCED: 750
};

export const awardXP = async (userId: string, amount: number, reason: string) => {
  const userRef = doc(db, 'gamification', userId);
  const userDoc = await getDoc(userRef);

  if (!userDoc.exists()) {
    // Initialize user gamification data
    await setDoc(userRef, {
      xp: amount,
      level: 1,
      history: [{
        amount,
        reason,
        timestamp: new Date()
      }],
      badges: [],
      lastActive: serverTimestamp()
    });
  } else {
    // Update existing user data
    const currentXP = userDoc.data().xp || 0;
    const newXP = currentXP + amount;
    const newLevel = Math.floor(newXP / 1000) + 1;

    await updateDoc(userRef, {
      xp: increment(amount),
      level: newLevel,
      history: arrayUnion({
        amount,
        reason,
        timestamp: new Date()
      }),
      lastActive: serverTimestamp()
    });
  }
};

export const getUserGamification = async (userId: string) => {
  const userRef = doc(db, 'gamification', userId);
  const userDoc = await getDoc(userRef);
  return userDoc.exists() ? userDoc.data() : null;
};
