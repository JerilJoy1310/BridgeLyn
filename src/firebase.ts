import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, signInWithEmailAndPassword as firebaseSignInWithEmailAndPassword, createUserWithEmailAndPassword as firebaseCreateUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, getDoc, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    console.error("Error signing in with Google:", error);
    if (error.code === 'auth/popup-blocked') {
      throw new Error("The sign-in popup was blocked by your browser. Please allow popups for this site.");
    } else if (error.code === 'auth/cancelled-popup-request') {
      throw new Error("The sign-in process was cancelled. Please try again.");
    } else if (error.code === 'auth/unauthorized-domain') {
      throw new Error("This domain is not authorized for Google Sign-in. Please check your Firebase settings.");
    }
    throw new Error(error.message || "Failed to sign in with Google. Please try again.");
  }
};

export const signInWithGoogleForSheets = async (): Promise<string> => {
  try {
    const sheetsProvider = new GoogleAuthProvider();
    sheetsProvider.addScope('https://www.googleapis.com/auth/spreadsheets');
    const result = await signInWithPopup(auth, sheetsProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Failed to retrieve Google Sheets access token.");
    }
    return credential.accessToken;
  } catch (error: any) {
    console.error("Error authenticating for Sheets:", error);
    if (error.code === 'auth/popup-blocked') {
      throw new Error("The sign-in popup was blocked by your browser. Please allow popups for this site.");
    }
    throw error;
  }
};

export const signInWithEmail = async (email: string, pass: string) => {
  try {
    const result = await firebaseSignInWithEmailAndPassword(auth, email, pass);
    return result.user;
  } catch (error: any) {
    console.error("Error signing in with Email:", error);
    if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
      throw new Error("Invalid email or password. Super Admins must use authorized credentials.");
    }
    throw new Error(error.message || "Failed to sign in. Please try again.");
  }
};

export const signUpWithEmail = async (email: string, pass: string) => {
  try {
    const result = await firebaseCreateUserWithEmailAndPassword(auth, email, pass);
    return result.user;
  } catch (error: any) {
    console.error("Error signing up with Email:", error);
    if (error.code === 'auth/email-already-in-use') {
      throw new Error("This email is already registered. Please login instead.");
    } else if (error.code === 'auth/weak-password') {
      throw new Error("Password is too weak. Use at least 6 characters.");
    }
    throw new Error(error.message || "Failed to create account. Please try again.");
  }
};

export const logUserSessionEntry = async (user: any, role: string): Promise<string | null> => {
  if (!user || !user.email) return null;
  try {
    const sessionData = {
      uid: user.uid,
      email: user.email.toLowerCase(),
      displayName: user.displayName || 'Anonymous',
      role: role || 'student',
      entryTime: new Date().toISOString(),
      exitTime: null
    };
    const docRef = await addDoc(collection(db, 'user_sessions'), sessionData);
    localStorage.setItem('active_session_id', docRef.id);
    return docRef.id;
  } catch (err) {
    console.error("Failed to log user session entry:", err);
    return null;
  }
};

export const logUserSessionExit = async (): Promise<void> => {
  const sessionId = localStorage.getItem('active_session_id');
  if (!sessionId) return;
  try {
    const sessionRef = doc(db, 'user_sessions', sessionId);
    await updateDoc(sessionRef, {
      exitTime: new Date().toISOString()
    });
    localStorage.removeItem('active_session_id');
  } catch (err) {
    console.error("Failed to update user session exit time:", err);
  }
};

export const logout = async () => {
  await logUserSessionExit();
  return signOut(auth);
};

// Error handling helper
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const isQuotaExceeded = errorMessage.toLowerCase().includes('quota exceeded') || 
                          errorMessage.toLowerCase().includes('resource exhausted') ||
                          errorMessage.includes('code=resource-exhausted');
  
  const errInfo: FirestoreErrorInfo = {
    error: isQuotaExceeded ? "Firebase Firestore Quota Exceeded. The daily free tier limit has been reached. Operations will resume after the next quota reset (usually 12:00 AM PST)." : errorMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };

  console.error('Firestore Error: ', JSON.stringify(errInfo));
  
  // Dispatch a global event for UI to react
  if (isQuotaExceeded) {
    window.dispatchEvent(new CustomEvent('firestore-quota-exceeded', { detail: errInfo }));
  }
  
  throw new Error(JSON.stringify(errInfo));
}
