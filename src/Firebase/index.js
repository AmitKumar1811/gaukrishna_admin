// Import the functions you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getMessaging } from "firebase/messaging";
import { getFunctions } from "firebase/functions";
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDS0CIOR3D2xLT3kA8jB-4N8l0H9KZR-vA",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "active-axle-316817.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "active-axle-316817",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "active-axle-316817.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "378850625567",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:378850625567:web:2bdfd1e77728417b43ad2a",
};
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app, firebaseConfig.storageBucket);
export const messaging = getMessaging(app);
export const functions = getFunctions(app, "us-central1");
export default app;
