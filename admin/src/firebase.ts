import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

// Replace these with your actual Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyAjHNcF0YxsZIu4b6U9VX7G8r4eAznbS8o",
  authDomain: "nebula-sync-ai.firebaseapp.com",
  projectId: "nebula-sync-ai",
  storageBucket: "nebula-sync-ai.firebasestorage.app",
  messagingSenderId: "68034964180",
  appId: "1:68034964180:web:8404efdde59156f6292941"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);
