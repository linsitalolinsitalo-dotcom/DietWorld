
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY || "AIzaSyDUN3G2mj01KvvIyys4IGDp4aCUeU9nyyg",
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || "diario-alimentar-pro---beta.firebaseapp.com",
  databaseURL: process.env.VITE_FIREBASE_DATABASE_URL || "https://diario-alimentar-pro---beta-default-rtdb.firebaseio.com",
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || "diario-alimentar-pro---beta",
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || "diario-alimentar-pro---beta.firebasestorage.app",
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "284557457554",
  appId: process.env.VITE_FIREBASE_APP_ID || "1:284557457554:web:8d787ccdd5da04fc0e8e4b",
  measurementId: process.env.VITE_FIREBASE_MEASUREMENT_ID || "G-ZD5R8XEJ60"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getDatabase(app);
export const storage = getStorage(app);
