// Login Page Component
import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import './LoginPage.css';

export function LoginPage() {
    const {
        signInWithGoogle,
        signInWithEmailPassword,
        signUpWithEmailPassword,
        sendPasswordReset,
        authError,
        clearAuthError,
    } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [info, setInfo] = useState<string | null>(null);
    const [mode, setMode] = useState<'signin' | 'signup'>('signin');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');

    useEffect(() => {
        if (authError) {
            setError(authError);
        }
    }, [authError]);

    const handleGoogleSignIn = async () => {
        setLoading(true);
        setError(null);
        setInfo(null);
        clearAuthError();
        try {
            await signInWithGoogle();
        } catch (err) {
            setError('Failed to sign in. Please try again.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleEmailAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setInfo(null);
        clearAuthError();

        try {
            if (mode === 'signin') {
                await signInWithEmailPassword(email, password);
            } else {
                await signUpWithEmailPassword(email, password, displayName);
            }
        } catch (err: any) {
            const code = err?.code || '';
            if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
                setError('Invalid email or password.');
            } else if (code === 'auth/email-already-in-use') {
                setError('This email already has an account. Use sign in instead.');
            } else if (code === 'auth/weak-password') {
                setError('Password must be at least 6 characters.');
            } else if (code === 'auth/operation-not-allowed') {
                setError('Email/password login is not enabled in Firebase Auth yet.');
            } else {
                setError('Authentication failed. Please try again.');
            }
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async () => {
        const normalizedEmail = email.trim();
        if (!normalizedEmail) {
            setError('Enter your email first, then click Forgot password.');
            return;
        }

        setLoading(true);
        setError(null);
        setInfo(null);
        clearAuthError();

        try {
            await sendPasswordReset(normalizedEmail);
            setInfo('Password reset email sent. Check your inbox.');
        } catch (err: any) {
            const code = err?.code || '';
            if (code === 'auth/user-not-found') {
                setError('No account found with this email.');
            } else if (code === 'auth/invalid-email') {
                setError('Enter a valid email address.');
            } else {
                setError('Could not send reset email. Please try again.');
            }
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-header">
                    <h1>Social Media Tracker</h1>
                    <p className="tagline">Organize. Schedule. Deliver.</p>
                </div>

                {error && (
                    <div className="error-message" role="alert">
                        {error}
                    </div>
                )}

                {info && (
                    <div className="info-message" role="status">
                        {info}
                    </div>
                )}

                <div className="auth-mode-toggle" role="tablist" aria-label="Authentication mode">
                    <button
                        type="button"
                        className={`auth-mode-btn ${mode === 'signin' ? 'auth-mode-btn--active' : ''}`}
                        onClick={() => {
                            setMode('signin');
                            setError(null);
                            setInfo(null);
                            clearAuthError();
                        }}
                    >
                        Sign in
                    </button>
                    <button
                        type="button"
                        className={`auth-mode-btn ${mode === 'signup' ? 'auth-mode-btn--active' : ''}`}
                        onClick={() => {
                            setMode('signup');
                            setError(null);
                            setInfo(null);
                            clearAuthError();
                        }}
                    >
                        Create account
                    </button>
                </div>

                <form className="email-auth-form" onSubmit={handleEmailAuth}>
                    {mode === 'signup' && (
                        <input
                            type="text"
                            className="auth-input"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="Full name (optional)"
                            autoComplete="name"
                        />
                    )}
                    <input
                        type="email"
                        className="auth-input"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email"
                        autoComplete="email"
                        required
                    />
                    <input
                        type="password"
                        className="auth-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                        minLength={6}
                        required
                    />
                    {mode === 'signin' && (
                        <button
                            type="button"
                            className="forgot-password-link"
                            onClick={handleForgotPassword}
                            disabled={loading}
                        >
                            Forgot password?
                        </button>
                    )}
                    <button type="submit" disabled={loading} className="email-signin-button">
                        {loading ? 'Please wait...' : mode === 'signin' ? 'Sign in with Email' : 'Create account'}
                    </button>
                </form>

                <div className="login-divider" aria-hidden="true">
                    <span>or</span>
                </div>

                <button
                    onClick={handleGoogleSignIn}
                    disabled={loading}
                    className="google-signin-button"
                >
                    {loading ? (
                        <>
                            <span className="spinner" aria-hidden="true"></span>
                            Signing in...
                        </>
                    ) : (
                        <>
                            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                                <path
                                    fill="currentColor"
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                />
                                <path
                                    fill="currentColor"
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                />
                                <path
                                    fill="currentColor"
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                />
                                <path
                                    fill="currentColor"
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                />
                            </svg>
                            Continue with Google
                        </>
                    )}
                </button>

                <p className="login-footer">
                    Sign in to manage your social media content calendar.
                </p>
            </div>
        </div>
    );
}
