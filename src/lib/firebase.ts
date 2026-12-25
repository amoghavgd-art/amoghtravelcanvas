import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ActiveLocation, SavedItinerary, SavedStop } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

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
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

const clampStr = (val: string, max: number) => (val || '').trim().slice(0, max);

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  const user = cred.user;
  const userPath = `users/${user.uid}`;
  try {
    // Check if profile exists first so createdAt stays immutable on subsequent logins
    let exists = false;
    try {
      const snap = await getDocFromServer(doc(db, 'users', user.uid));
      exists = snap.exists();
    } catch {
      exists = false;
    }

    if (exists) {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: clampStr(user.displayName || 'Traveler', 120),
        photoURL: clampStr(user.photoURL || '', 500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        displayName: clampStr(user.displayName || 'Traveler', 120),
        photoURL: clampStr(user.photoURL || '', 500),
        email: clampStr(user.email || '', 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    // Non-fatal if profile sync hits a transient error while auth succeeded, but log structured info
    console.error('Profile sync warning:', error);
    void userPath;
  }
  return user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

function sanitizeStop(loc: ActiveLocation | SavedStop): SavedStop {
  return {
    id: clampStr(loc.id, 80),
    name: clampStr(loc.name, 120),
    region: clampStr(loc.region || '', 120),
    tagline: clampStr(loc.tagline || '', 240),
    detourNote: clampStr(loc.detourNote || '', 300),
    imageSearchQuery: clampStr(loc.imageSearchQuery || '', 140),
    category: loc.category,
    lat: Number.isFinite(loc.lat) ? Math.max(-90, Math.min(90, loc.lat)) : 0,
    lng: Number.isFinite(loc.lng) ? Math.max(-180, Math.min(180, loc.lng)) : 0,
    chaosFactor: Math.max(0, Math.min(100, Math.round(loc.chaosFactor || 50))),
    imageUrl: clampStr(loc.imageUrl || '', 700),
  };
}

export async function fetchUserItineraries(uid: string): Promise<SavedItinerary[]> {
  const path = 'itineraries';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        title: String(data.title || 'Untitled Drift'),
        summary: String(data.summary || ''),
        chaosLevel: typeof data.chaosLevel === 'number' ? data.chaosLevel : 50,
        stops: Array.isArray(data.stops) ? (data.stops as SavedStop[]) : [],
        notes: String(data.notes || ''),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    // Fallback query without orderBy in case composite index is still building
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('index') || msg.includes('failed-precondition')) {
      try {
        const simpleQ = query(
          collection(db, path),
          where('ownerId', '==', uid),
          limit(40)
        );
        const snap = await getDocs(simpleQ);
        return snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || ''),
            title: String(data.title || 'Untitled Drift'),
            summary: String(data.summary || ''),
            chaosLevel: typeof data.chaosLevel === 'number' ? data.chaosLevel : 50,
            stops: Array.isArray(data.stops) ? (data.stops as SavedStop[]) : [],
            notes: String(data.notes || ''),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
      } catch (innerError) {
        handleFirestoreError(innerError, OperationType.LIST, path);
      }
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveItinerary(params: {
  ownerId: string;
  title: string;
  summary: string;
  chaosLevel: number;
  stops: Array<ActiveLocation | SavedStop>;
  notes?: string;
}): Promise<string> {
  const path = 'itineraries';
  const cleanTitle = clampStr(params.title || 'Untitled Drift', 120) || 'Untitled Drift';
  const payload = {
    ownerId: params.ownerId,
    title: cleanTitle,
    summary: clampStr(params.summary || '', 600),
    chaosLevel: Math.max(0, Math.min(100, Math.round(params.chaosLevel))),
    stops: params.stops.slice(0, 24).map(sanitizeStop),
    notes: clampStr(params.notes || '', 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateItinerary(
  id: string,
  updates: {
    title: string;
    summary: string;
    chaosLevel: number;
    stops: Array<ActiveLocation | SavedStop>;
    notes?: string;
  }
): Promise<void> {
  const path = `itineraries/${id}`;
  const payload = {
    title: clampStr(updates.title || 'Untitled Drift', 120) || 'Untitled Drift',
    summary: clampStr(updates.summary || '', 600),
    chaosLevel: Math.max(0, Math.min(100, Math.round(updates.chaosLevel))),
    stops: updates.stops.slice(0, 24).map(sanitizeStop),
    notes: clampStr(updates.notes || '', 1000),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, 'itineraries', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItinerary(id: string): Promise<void> {
  const path = `itineraries/${id}`;
  try {
    await deleteDoc(doc(db, 'itineraries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
