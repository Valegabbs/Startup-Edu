import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';
import { HistoryItem, UserProfile, KnowledgeArea } from '../types';
import firebaseConfig from '../firebase-applet-config.json';

// Support Vercel environment variables as overrides/fallbacks
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfig.appId,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || firebaseConfig.firestoreDatabaseId
};

// Initialize Firebase dynamically from config file
const app = initializeApp(config);

// Initialize Firestore utilizing the applet custom database reference name
const db = getFirestore(app, config.firestoreDatabaseId);

// Services exports
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

export { app, db, auth, googleProvider };

// Helper Types for Firebase
export interface DBUserProfile {
  uid: string;
  name: string;
  nickname: string;
  email: string;
  birthDate: string;
  defaultArea: KnowledgeArea;
  avatar?: string;
  weeklyEssayGoal?: number;
  dailyStudyGoal?: number;
  weeklyStudyGoal?: number;
  createdAt: any;
  updatedAt: any;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Saves a user academic and personal metadata profile inside Firestore.
 */
export async function saveFirebaseUserProfile(uid: string, profile: Partial<DBUserProfile>): Promise<void> {
  const userRef = doc(db, 'users', uid);
  try {
    const cleanedProfile = Object.fromEntries(
      Object.entries(profile).filter(([_, v]) => v !== undefined)
    );
    await setDoc(userRef, {
      ...cleanedProfile,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

/**
 * Fetches a user's stored academic and metadata profile from Firestore.
 */
export async function fetchFirebaseUserProfile(uid: string): Promise<DBUserProfile | null> {
  const userRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as DBUserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    return null;
  }
}

/**
 * Saves a new correction result or tutoring history item into the user's subcollection.
 */
export async function saveHistoryItemToFirestore(uid: string, item: HistoryItem): Promise<void> {
  // We use the same item ID to synchronize seamlessly
  const docRef = doc(db, 'users', uid, 'history', item.id);
  
  // Prepare payload, converting undefined values which fail in Firestore
  const payload: any = {
    id: item.id,
    topic: item.topic || '',
    date: item.date || new Date().toISOString().split('T')[0],
    status: item.status || 'Corrigido',
    area: item.area || KnowledgeArea.BASIC,
    subject: item.subject || '',
    createdAt: serverTimestamp(),
  };

  if (item.score !== undefined) payload.score = item.score;
  
  if (item.correction) {
    payload.correction = JSON.parse(JSON.stringify(item.correction));
  }
  if (item.tutoring) {
    payload.tutoring = JSON.parse(JSON.stringify(item.tutoring));
  }
  if (item.originalSubmission) {
    // Ensure file is removed from originalSubmission if present as File object cannot be serialized
    const sub = { ...item.originalSubmission };
    delete sub.file;
    payload.originalSubmission = JSON.parse(JSON.stringify(sub));
  }

  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/history/${item.id}`);
  }
}

/**
 * Fetches the complete list of history items for a user.
 */
export async function fetchUserHistoryFromFirestore(uid: string): Promise<HistoryItem[]> {
  const collRef = collection(db, 'users', uid, 'history');
  // Order by createdAt or date descending
  const q = query(collRef);
  try {
    const snap = await getDocs(q);
    const items: HistoryItem[] = [];
    
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      items.push({
        id: data.id,
        topic: data.topic,
        date: data.date,
        status: data.status,
        score: data.score,
        correction: data.correction,
        tutoring: data.tutoring,
        area: data.area,
        subject: data.subject,
        originalSubmission: data.originalSubmission,
      });
    });

    // Sort locally by date descending
    return items.sort((a, b) => b.id.localeCompare(a.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/history`);
    return [];
  }
}

/**
 * Deletes a single history item from firestore
 */
export async function deleteHistoryItemFromFirestore(uid: string, itemId: string): Promise<void> {
  const docRef = doc(db, 'users', uid, 'history', itemId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/history/${itemId}`);
  }
}

/**
 * Submits feedback from results pages to Firestore.
 */
export async function submitResultFeedbackToFirestore(feedbackData: {
  userId?: string;
  userEmail?: string;
  userName?: string;
  itemId: string;
  itemTopic: string;
  area: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const colRef = collection(db, 'feedbacks');
  try {
    const cleanedFeedback = Object.fromEntries(
      Object.entries(feedbackData).filter(([_, v]) => v !== undefined)
    );
    await addDoc(colRef, {
      ...cleanedFeedback,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'feedbacks');
  }
}
