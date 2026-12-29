import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut
} from 'firebase/auth';

// Support credentials from both .env (Vite) and optional browser runtime config
export const getFirebaseConfig = () => {
  let runtimeConfig = null;
  try {
    const saved = localStorage.getItem('ljp_firebase_config');
    if (saved) runtimeConfig = JSON.parse(saved);
  } catch (e) {
    console.warn("Could not parse runtime firebase config", e);
  }

  return {
    apiKey: runtimeConfig?.apiKey || import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCHCP7Jjx55R8cEiiMVIB10IZkw2iJzXxQ",
    authDomain: runtimeConfig?.authDomain || import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "smart-attendence-system-b8fe5.firebaseapp.com",
    projectId: runtimeConfig?.projectId || import.meta.env.VITE_FIREBASE_PROJECT_ID || "smart-attendence-system-b8fe5",
    storageBucket: runtimeConfig?.storageBucket || import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "smart-attendence-system-b8fe5.firebasestorage.app",
    messagingSenderId: runtimeConfig?.messagingSenderId || import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "566332662505",
    appId: runtimeConfig?.appId || import.meta.env.VITE_FIREBASE_APP_ID || "1:566332662505:web:4bf5bc76dfa5a291308678"
  };
};

export const isFirebaseConfigured = () => {
  const config = getFirebaseConfig();
  return (
    typeof config.apiKey === 'string' &&
    config.apiKey.trim().length > 0 &&
    !config.apiKey.includes('your-api-key') &&
    typeof config.authDomain === 'string' &&
    config.authDomain.trim().length > 0 &&
    !config.authDomain.includes('your-project')
  );
};

export const saveFirebaseRuntimeConfig = (newConfig) => {
  try {
    localStorage.setItem('ljp_firebase_config', JSON.stringify(newConfig));
  } catch (e) {
    console.error("Failed to save runtime firebase config:", e);
  }
};

export const getFirebaseAuth = () => {
  const config = getFirebaseConfig();
  if (!isFirebaseConfigured()) return null;

  const app = getApps().length > 0 ? getApp() : initializeApp(config);
  return getAuth(app);
};

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

/**
 * Triggers native Google Sign-in popup using Firebase Auth.
 * Returns user profile { email, name, photoURL, uid } on success.
 */
export const signInWithGoogleDirect = async () => {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }

  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  return {
    email: user.email,
    name: user.displayName || user.email?.split('@')[0],
    photoURL: user.photoURL,
    uid: user.uid
  };
};

export const signUpWithFirebaseEmail = async (email, password, displayName = '') => {
  const auth = getFirebaseAuth();
  if (!auth) return { success: false, error: 'FIREBASE_NOT_CONFIGURED' };
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (displayName && cred.user) {
      await updateProfile(cred.user, { displayName }).catch(() => {});
    }
    return { success: true, user: cred.user };
  } catch (err) {
    // If already exists in Firebase, still allow Supabase flow to proceed
    if (err?.code === 'auth/email-already-in-use') {
      return { success: true, alreadyExists: true };
    }
    return { success: false, code: err?.code, message: err?.message };
  }
};

export const signInWithFirebaseEmail = async (email, password) => {
  const auth = getFirebaseAuth();
  if (!auth) return { success: false, error: 'FIREBASE_NOT_CONFIGURED' };
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return { success: true, user: cred.user };
  } catch (err) {
    return { success: false, code: err?.code, message: err?.message };
  }
};

export const resetFirebasePassword = async (email) => {
  const auth = getFirebaseAuth();
  if (!auth) return { success: false };
  try {
    await sendPasswordResetEmail(auth, email);
    return { success: true };
  } catch (err) {
    return { success: false, code: err?.code, message: err?.message };
  }
};

export const signOutFirebase = async () => {
  const auth = getFirebaseAuth();
  if (!auth) return;
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
};
