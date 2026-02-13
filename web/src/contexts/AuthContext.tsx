// Authentication Context
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
    browserLocalPersistence,
    type User as FirebaseUser,
    createUserWithEmailAndPassword,
    getRedirectResult,
    onAuthStateChanged,
    sendPasswordResetEmail,
    setPersistence,
    signInWithEmailAndPassword,
    signInWithPopup,
    signInWithRedirect,
    signOut as firebaseSignOut,
    updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import type { User } from '../types';

interface AuthContextType {
    user: User | null;
    loading: boolean;
    authError: string | null;
    clearAuthError: () => void;
    signInWithGoogle: () => Promise<void>;
    signInWithEmailPassword: (email: string, password: string) => Promise<void>;
    signUpWithEmailPassword: (email: string, password: string, displayName?: string) => Promise<void>;
    sendPasswordReset: (email: string) => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    console.log('AuthProvider initializing');
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState<string | null>(null);

    const mapAuthErrorMessage = (error: any): string => {
        const code = error?.code || '';

        if (code === 'auth/unauthorized-domain') {
            return 'Google sign-in is blocked for this domain. Ask admin to add this domain in Firebase Auth.';
        }
        if (code === 'auth/account-exists-with-different-credential') {
            return 'This email is registered with a different login method. Use email/password or reset password.';
        }
        if (code === 'auth/popup-blocked') {
            return 'Popup was blocked by your browser. Try again or allow popups for this site.';
        }
        if (code === 'auth/operation-not-allowed') {
            return 'Google sign-in is not enabled in Firebase Authentication settings.';
        }

        return 'Authentication failed. Please try again.';
    };

    useEffect(() => {
        let mounted = true;

        setPersistence(auth, browserLocalPersistence).catch((error) => {
            console.error('Failed to set auth persistence:', error);
        });

        getRedirectResult(auth).catch((error) => {
            console.error('Redirect sign-in result error:', error);
            if (mounted) {
                setAuthError(mapAuthErrorMessage(error));
            }
        });

        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
            if (firebaseUser) {
                let isSuperAdmin = false;
                try {
                    const tokenResult = await firebaseUser.getIdTokenResult();
                    isSuperAdmin = tokenResult.claims.super_admin === true;
                } catch (tokenError) {
                    console.warn('Failed to read auth token claims:', tokenError);
                }

                setUser({
                    uid: firebaseUser.uid,
                    email: firebaseUser.email,
                    displayName: firebaseUser.displayName,
                    photoURL: firebaseUser.photoURL,
                    isSuperAdmin,
                });
            } else {
                setUser(null);
            }
            setLoading(false);
        });

        return () => {
            mounted = false;
            unsubscribe();
        };
    }, []);

    const signInWithGoogle = async () => {
        try {
            setAuthError(null);
            googleProvider.setCustomParameters({ prompt: 'select_account' });
            await signInWithPopup(auth, googleProvider);
        } catch (error) {
            const code = (error as any)?.code || '';

            // Fallback for browsers/environments where popups are restricted.
            if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
                try {
                    await signInWithRedirect(auth, googleProvider);
                    return;
                } catch (redirectError) {
                    console.error('Redirect fallback sign in error:', redirectError);
                    setAuthError(mapAuthErrorMessage(redirectError));
                    throw redirectError;
                }
            }

            console.error('Sign in error:', error);
            setAuthError(mapAuthErrorMessage(error));
            throw error;
        }
    };

    const signOut = async () => {
        try {
            setAuthError(null);
            await firebaseSignOut(auth);
        } catch (error) {
            console.error('Sign out error:', error);
            throw error;
        }
    };

    const signInWithEmailPassword = async (email: string, password: string) => {
        try {
            setAuthError(null);
            await signInWithEmailAndPassword(auth, email.trim(), password);
        } catch (error) {
            console.error('Email sign in error:', error);
            throw error;
        }
    };

    const signUpWithEmailPassword = async (email: string, password: string, displayName?: string) => {
        try {
            setAuthError(null);
            const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
            if (displayName?.trim()) {
                await updateProfile(credential.user, { displayName: displayName.trim() });
            }
        } catch (error) {
            console.error('Email sign up error:', error);
            throw error;
        }
    };

    const sendPasswordReset = async (email: string) => {
        try {
            setAuthError(null);
            await sendPasswordResetEmail(auth, email.trim());
        } catch (error) {
            console.error('Password reset error:', error);
            throw error;
        }
    };

    const clearAuthError = () => setAuthError(null);

    return (
        <AuthContext.Provider value={{
            user,
            loading,
            authError,
            clearAuthError,
            signInWithGoogle,
            signInWithEmailPassword,
            signUpWithEmailPassword,
            sendPasswordReset,
            signOut,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
}
