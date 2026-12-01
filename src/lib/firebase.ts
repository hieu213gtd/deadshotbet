import { getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBjukOy6BnZb35ETAOHudBV-eBf2sOoY7o",
  authDomain: "fateful-gamble.firebaseapp.com",
  projectId: "fateful-gamble",
  storageBucket: "fateful-gamble.firebasestorage.app",
  messagingSenderId: "759291462838",
  appId: "1:759291462838:web:cb718391a75cd561e95217",
  measurementId: "G-2JCD7WGRF4",
};

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(app);
