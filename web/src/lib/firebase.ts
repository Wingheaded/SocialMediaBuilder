// Firebase Configuration
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: "AIzaSyAy2eKmFMB9NVhnKDCvharb8WBD8bxDqvg",
    authDomain: "social-tracker-dev.firebaseapp.com",
    projectId: "social-tracker-dev",
    storageBucket: "social-tracker-dev.firebasestorage.app",
    messagingSenderId: "837962987070",
    appId: "1:837962987070:web:9c75e4ba31e782ae2e436f"
};

console.log('Initializing Firebase...');
// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
console.log('Firebase initialized');
