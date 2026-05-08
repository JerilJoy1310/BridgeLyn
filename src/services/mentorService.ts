import { collection, getDocs, query, limit, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Mentor } from '../types';

let mentorCache: Mentor[] | null = null;
let lastFetchTime: number = 0;
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

export const fetchMentors = async (forceRefresh = false): Promise<Mentor[]> => {
  const now = Date.now();
  
  // 1. Return in-memory cache if fresh
  if (!forceRefresh && mentorCache && (now - lastFetchTime < CACHE_DURATION)) {
    return mentorCache;
  }

  // 2. Try localStorage cache
  if (!forceRefresh) {
    const localCached = localStorage.getItem('bridgelyn_mentors_v2');
    if (localCached) {
      const { data, timestamp } = JSON.parse(localCached);
      if (now - timestamp < CACHE_DURATION) {
        mentorCache = data;
        lastFetchTime = timestamp;
        return data;
      }
    }
  }

  // 3. Fetch from Firestore
  try {
    // Only fetch a reasonable amount if it's for a list, 
    // or fetch all if it's a small collection. 
    // Let's limit to 100 to avoid excessive reads if the DB grows.
    const q = query(collection(db, 'mentors'), orderBy('order', 'asc'), limit(100));
    const snap = await getDocs(q);
    const mentors = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mentor));
    
    // Update caches
    mentorCache = mentors;
    lastFetchTime = now;
    localStorage.setItem('bridgelyn_mentors_v2', JSON.stringify({
      data: mentors,
      timestamp: now
    }));

    return mentors;
  } catch (err) {
    console.error("mentorService: Failed to fetch mentors", err);
    // Return stale cache if available, otherwise empty
    return mentorCache || [];
  }
};

export const getMentorsSync = (): Mentor[] => {
  if (mentorCache) return mentorCache;
  
  const localCached = localStorage.getItem('bridgelyn_mentors_v2');
  if (localCached) {
    const { data } = JSON.parse(localCached);
    mentorCache = data;
    return data;
  }
  
  return [];
};
