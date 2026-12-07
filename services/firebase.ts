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
  where,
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
  birthDate?: string;
  defaultArea?: KnowledgeArea;
  avatar?: string;
  weeklyEssayGoal?: number;
  dailyStudyGoal?: number;
  weeklyStudyGoal?: number;
  userType?: 'aluno' | 'escola';
  phone?: string;
  schoolCode?: string;
  schoolName?: string;
  schoolAddress?: string;
  schoolStreet?: string;
  schoolCity?: string;
  schoolState?: string;
  schoolCep?: string;
  schoolPhone?: string;
  turmas?: string[];
  turma?: string;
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

function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
  const isPermissionError = 
    (error && error.code === 'permission-denied') || 
    (error && error.message && (error.message.includes('permission') || error.message.includes('insufficient')));

  if (isPermissionError) {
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
    console.error('Firestore Permission Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  } else {
    console.error('Firestore Connection/Other Error: ', error);
    const errStr = String(error?.message || error || "");
    if (errStr.includes("unavailable") || errStr.includes("reach Cloud") || errStr.includes("Could not reach")) {
      throw new Error("Não foi possível conectar ao banco de dados (Firestore). Verifique sua conexão ou se o limite de cotas do projeto Firebase foi atingido.");
    }
    throw error instanceof Error ? error : new Error(String(error));
  }
}

export function determineUserType(dbProfile: DBUserProfile | null | undefined): 'aluno' | 'escola' {
  if (!dbProfile) return 'aluno';

  const hasSchoolDetails = Boolean(
    dbProfile.schoolName || 
    dbProfile.schoolPhone || 
    dbProfile.schoolAddress || 
    dbProfile.schoolStreet || 
    dbProfile.schoolCity || 
    dbProfile.schoolCep || 
    (Array.isArray(dbProfile.turmas) && dbProfile.turmas.length > 0)
  );

  if (hasSchoolDetails) {
    return 'escola';
  }

  if (dbProfile.userType === 'escola') {
    return 'escola';
  }

  return 'aluno';
}

/**
 * Saves a user academic and personal metadata profile inside Firestore.
 */
export async function saveFirebaseUserProfile(uid: string, profile: Partial<DBUserProfile>): Promise<void> {
  if (!uid || uid === 'guest') return;
  await auth.authStateReady();
  if (!auth.currentUser) {
    console.warn(`saveFirebaseUserProfile ignored: No authenticated user session.`);
    return;
  }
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
  if (!uid || uid === 'guest') return null;
  await auth.authStateReady();
  if (!auth.currentUser) {
    console.warn(`fetchFirebaseUserProfile ignored: No authenticated user session.`);
    return null;
  }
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
  if (!uid || uid === 'guest') return;
  await auth.authStateReady();
  if (!auth.currentUser) {
    console.warn(`saveHistoryItemToFirestore ignored: No authenticated user session.`);
    return;
  }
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
  if (item.chatClosed !== undefined) payload.chatClosed = item.chatClosed;
  if (item.chatMessages !== undefined) {
    payload.chatMessages = JSON.parse(JSON.stringify(item.chatMessages));
  }
  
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
  if (!uid || uid === 'guest') return [];
  await auth.authStateReady();
  if (!auth.currentUser) {
    console.warn(`fetchUserHistoryFromFirestore ignored: No authenticated user session.`);
    return [];
  }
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
        chatClosed: data.chatClosed || false,
        chatMessages: data.chatMessages || undefined,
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
  if (!uid || uid === 'guest') return;
  await auth.authStateReady();
  if (!auth.currentUser) return;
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

/**
 * Generates a unique 6-character random school code (ESC-XXXXX)
 */
export function generateSchoolCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'ESC-';
  for (let i = 0; i < 5; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Fetches all students linked to a school code
 */
export async function fetchStudentsBySchool(schoolCode: string): Promise<DBUserProfile[]> {
  if (!schoolCode) return [];
  await auth.authStateReady();
  const q = query(
    collection(db, 'users'),
    where('schoolCode', '==', schoolCode),
    where('userType', '==', 'aluno')
  );
  try {
    const snap = await getDocs(q);
    const students: DBUserProfile[] = [];
    snap.forEach((docSnap) => {
      students.push(docSnap.data() as DBUserProfile);
    });
    return students;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'users');
    return [];
  }
}

/**
 * Deletes student profile and entire history subcollection documents
 */
export async function deleteStudentAccountAndHistory(studentUid: string): Promise<void> {
  if (!studentUid || studentUid === 'guest') return;
  await auth.authStateReady();
  if (!auth.currentUser) return;
  try {
    // 1. Delete history subcollection items
    const collRef = collection(db, 'users', studentUid, 'history');
    const snap = await getDocs(collRef);
    const promises = snap.docs.map(docSnap => deleteDoc(doc(db, 'users', studentUid, 'history', docSnap.id)));
    await Promise.all(promises);

    // 2. Delete user profile doc
    await deleteDoc(doc(db, 'users', studentUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${studentUid}`);
  }
}

/**
 * Verifies if a school code exists and returns its official name and configured classes.
 */
export async function getSchoolInfoAndClasses(schoolCode: string): Promise<{ schoolName: string; turmas: string[] } | null> {
  if (!schoolCode) return null;
  await auth.authStateReady();
  const q = query(
    collection(db, 'users'),
    where('schoolCode', '==', schoolCode),
    where('userType', '==', 'escola')
  );
  try {
    const snap = await getDocs(q);
    if (!snap.empty) {
      const data = snap.docs[0].data();
      return {
        schoolName: data.schoolName || data.name || 'Escola sem nome',
        turmas: data.turmas || []
      };
    }
    return null;
  } catch (error) {
    console.error("Error getting school info:", error);
    return null;
  }
}

/**
 * Fetches history items for multiple students in parallel
 */
export async function fetchAllStudentsHistory(studentsList: DBUserProfile[]): Promise<Record<string, HistoryItem[]>> {
  if (!studentsList || studentsList.length === 0) return {};
  await auth.authStateReady();
  if (!auth.currentUser) return {};
  const historyMap: Record<string, HistoryItem[]> = {};
  try {
    await Promise.all(studentsList.map(async (student) => {
      try {
        const hist = await fetchUserHistoryFromFirestore(student.uid);
        historyMap[student.uid] = hist;
      } catch (err) {
        console.error(`Error fetching history for student ${student.uid}:`, err);
        historyMap[student.uid] = [];
      }
    }));
  } catch (err) {
    console.error("Error in parallel fetchAllStudentsHistory:", err);
  }
  return historyMap;
}

