import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Validate required environment variables
const requiredEnvVars = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
];

const missingEnvVars = requiredEnvVars.filter(
  (varName) => !import.meta.env[varName]
);

if (missingEnvVars.length > 0) {
  console.warn(
    `Missing Firebase environment variables: ${missingEnvVars.join(', ')}`
  );
  console.warn('Firebase features will be disabled. Using LocalStorage fallback.');
}

// Initialize Firebase
let app: any = null;
let auth: any = null;
let db: any = null;

try {
  if (missingEnvVars.length === 0) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);

    // Connect to emulators in development
    if (import.meta.env.DEV) {
      try {
        // Only connect to emulators if they haven't been connected already
        if (!auth._delegate._config.emulator) {
          connectAuthEmulator(auth, 'http://localhost:9099');
        }
        if (!db._delegate._databaseId.projectId.includes('demo-')) {
          connectFirestoreEmulator(db, 'localhost', 8080);
        }
      } catch (error) {
        console.log('Firebase emulators not available, using production');
      }
    }
  }
} catch (error) {
  console.error('Firebase initialization failed:', error);
  console.warn('Falling back to LocalStorage only mode');
}

// Export Firebase instances
export { app, auth, db };

// Export configuration status
export const isFirebaseConfigured = missingEnvVars.length === 0 && app !== null;

// Export helper function to check if Firebase is available
export const isFirebaseAvailable = (): boolean => {
  return isFirebaseConfigured && navigator.onLine;
};

// Export environment info
export const isDevelopment = import.meta.env.DEV;
export const isProduction = import.meta.env.PROD;