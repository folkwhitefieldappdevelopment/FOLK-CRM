// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getAuth, type Auth } from "firebase/auth";
import { getStorage, type FirebaseStorage } from "firebase/storage";

/**
 * Firebase Client Configuration
 * 
 * This configuration is set up to use project: spiritual-gemv1-39818720-c204b.
 * Ensure your .env.local file contains the following credentials:
 * NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyAOff0MOvegV57xgv2Y1yvaa7I8ijRHhfQ
 * NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=spiritual-gemv1-39818720-c204b.firebaseapp.com
 * NEXT_PUBLIC_FIREBASE_PROJECT_ID=spiritual-gemv1-39818720-c204b
 * NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=spiritual-gemv1-39818720-c204b.appspot.com
 * NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1032880923980
 * NEXT_PUBLIC_FIREBASE_APP_ID=1:1032880923980:web:2459f3aa48a8f4034bdbe9
 */

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAOff0MOvegV57xgv2Y1yvaa7I8ijRHhfQ",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "spiritual-gemv1-39818720-c204b.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "spiritual-gemv1-39818720-c204b",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "spiritual-gemv1-39818720-c204b.appspot.com",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "1032880923980",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:1032880923980:web:2459f3aa48a8f4034bdbe9"
};


let app: FirebaseApp;
let db: Firestore;
let auth: Auth;
let storage: FirebaseStorage;
let configError: Error | null = null;

try {
  if (!firebaseConfig.apiKey || !firebaseConfig.authDomain || !firebaseConfig.projectId) {
    throw new Error("Firebase configuration is missing or incomplete. Please check your .env.local file.");
  }
  
  app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  
  // Note: Firestore persistence is intentionally disabled here to avoid "client is offline" errors
  // that often occur when switching project IDs while using cached data from a previous project.
  db = getFirestore(app);
  auth = getAuth(app);
  storage = getStorage(app);

} catch (error) {
  console.error("Firebase Initialization Error:", error);
  if (error instanceof Error) {
    configError = error;
  } else {
    configError = new Error('An unknown error occurred during Firebase initialization.');
  }
}

// @ts-ignore
export { db, auth, storage, configError };
