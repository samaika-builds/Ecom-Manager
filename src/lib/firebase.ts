import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export type SignInResult =
  | { status: 'success'; user: import('firebase/auth').User }
  | { status: 'cancelled' }
  | { status: 'blocked'; message: string }
  | { status: 'error'; message: string };

let activeSignInPromise: Promise<SignInResult> | null = null;

function getAuthErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code?: unknown }).code ?? '');
  }
  return '';
}

export async function signInWithGoogle(): Promise<SignInResult> {
  if (activeSignInPromise) {
    return activeSignInPromise;
  }

  activeSignInPromise = (async (): Promise<SignInResult> => {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      return { status: 'success', user: credential.user };
    } catch (error) {
      const code = getAuthErrorCode(error);
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        return { status: 'cancelled' };
      }
      if (code === 'auth/popup-blocked') {
        return {
          status: 'blocked',
          message: 'Pop-up blocked by browser. Please allow pop-ups and try again.',
        };
      }
      if (code === 'auth/unauthorized-domain') {
        return {
          status: 'error',
          message: 'This domain is not authorized for sign-in in Firebase Auth.',
        };
      }
      return {
        status: 'error',
        message: 'Unable to sign in right now. Please try again.',
      };
    } finally {
      activeSignInPromise = null;
    }
  })();

  return activeSignInPromise;
}

export async function signOutUser() {
  return signOut(auth);
}

// Run startup connection check
void testConnection();
