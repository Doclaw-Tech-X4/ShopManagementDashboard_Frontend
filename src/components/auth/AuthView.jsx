import { useState } from 'react';
import { MailCheck, KeyRound, LogIn, ArrowLeft } from 'lucide-react';
import AmbientBackground from '../layout/AmbientBackground';
import logo from '../layout/logo.png';
import { authApi, isDesktopApp, setAuthToken } from '../../services/api';
import './AuthView.css';

export default function AuthView({
    shopName = 'DukaGlass',
    pendingConfirmationEmail = '',
    onLoginSuccess,
    onRegisterAccount,
    onConfirmEmail,
}) {
    // Modes: 'login' | 'register' | 'confirm' | 'forgot' | 'reset'
    const [mode, setMode] = useState('login');
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [resetToken, setResetToken] = useState('');
    const [status, setStatus] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const switchMode = (nextMode) => {
        setMode(nextMode);
        setStatus(null);
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        const cleanEmail = email.trim().toLowerCase();
        setSubmitting(true);
        setStatus(null);

        try {
            const res = await authApi.login({ email: cleanEmail, password });
            if (res.access_token) {
                setAuthToken(res.access_token, res.user?.auth_user_id, res.offline_token);
            }
            const userObj = res.user
                ? {
                    id: res.user.id,
                    name: res.user.full_name,
                    email: res.user.email,
                    role: res.user.role,
                    emailConfirmed: res.user.email_confirmed,
                    token: res.access_token,
                    ownerId: res.user.auth_user_id,
                    offlineToken: res.offline_token,
                }
                : {
                    name: cleanEmail.split('@')[0],
                    email: cleanEmail,
                    role: 'Admin',
                    emailConfirmed: true,
                    token: res.access_token,
                };

            onLoginSuccess(userObj);
            return;
        } catch (apiErr) {
            const msg = apiErr.message || '';
            if (msg.toLowerCase().includes('not confirmed')) {
                setEmail(cleanEmail);
                setMode('confirm');
                setStatus({ type: 'info', text: 'Please confirm your email address before signing in.' });
                setSubmitting(false);
                return;
            }

            // Desktop local-first fallback: if Supabase is unreachable, sign in
            // against the local SQLite backend on this device.
            if (isDesktopApp()) {
                try {
                    const local = await authApi.desktopSession();
                    if (local?.access_token) {
                        setAuthToken(local.access_token, 'local-desktop-owner', local.offline_token || local.access_token);
                        onLoginSuccess({
                            id: 'local-desktop-owner',
                            name: cleanEmail.split('@')[0] || 'Shop Admin',
                            email: cleanEmail,
                            role: 'Admin',
                            emailConfirmed: true,
                            token: local.access_token,
                            ownerId: 'local-desktop-owner',
                            offlineToken: local.offline_token || local.access_token,
                        });
                        return;
                    }
                } catch {
                    // fall through to show the original sign-in error
                }
            }

            setStatus({ type: 'error', text: msg || 'Invalid email or password.' });
        } finally {
            setSubmitting(false);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        const cleanEmail = email.trim().toLowerCase();
        if (!name.trim() || !cleanEmail || password.length < 6) {
            setStatus({ type: 'error', text: 'Enter name, valid email, and password (min 6 chars).' });
            return;
        }

        setSubmitting(true);
        setStatus(null);

        try {
            const res = await authApi.register({
                full_name: name.trim(),
                email: cleanEmail,
                password,
                role: 'Admin',
            });
            onRegisterAccount({
                id: res.user?.id || Date.now(),
                name: res.user?.full_name || name.trim(),
                email: cleanEmail,
                role: res.user?.role || 'Admin',
                emailConfirmed: Boolean(res.user?.email_confirmed),
            });
            setEmail(cleanEmail);
            setMode('confirm');
            setStatus({
                type: 'info',
                text: res.message || `Confirmation code sent to ${cleanEmail}.`,
            });
        } catch (apiErr) {
            setStatus({
                type: 'error',
                text: isDesktopApp()
                    ? 'Supabase is unavailable. Connect to the internet to create and verify a desktop account.'
                    : (apiErr.message || 'Account creation requires an internet connection.'),
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirmSubmit = async (e) => {
        e.preventDefault();
        const targetEmail = (email || pendingConfirmationEmail).trim().toLowerCase();
        setSubmitting(true);
        setStatus(null);

        try {
            const res = await authApi.confirmEmail({
                email: targetEmail,
                token: otpCode.trim(),
                type: 'signup',
            });
            if (res.access_token) {
                setAuthToken(res.access_token, res.user?.auth_user_id, res.offline_token);
            }
            onConfirmEmail(targetEmail, otpCode.trim(), true);
            setOtpCode('');
            setMode('login');
            setStatus({ type: 'success', text: res.message || 'Email confirmed. You can now sign in.' });
        } catch (apiErr) {
            setStatus({
                type: 'error',
                text: apiErr.message || 'Email confirmation requires Supabase and an internet connection.',
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleForgotSubmit = async (e) => {
        e.preventDefault();
        const cleanEmail = email.trim().toLowerCase();
        setSubmitting(true);
        setStatus(null);

        try {
            const res = await authApi.forgotPassword({ email: cleanEmail });
            setMode('reset');
            setStatus({
                type: 'info',
                text: res.message || `Password reset instructions sent to ${cleanEmail}.`,
            });
        } catch (apiErr) {
            setStatus({
                type: 'error',
                text: apiErr.message || 'Password reset requires Supabase and an internet connection.',
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleResetSubmit = async (e) => {
        e.preventDefault();
        if (password.length < 6) {
            setStatus({ type: 'error', text: 'New password must be at least 6 characters.' });
            return;
        }
        if (password !== confirmPassword) {
            setStatus({ type: 'error', text: 'Passwords do not match.' });
            return;
        }

        setSubmitting(true);
        setStatus(null);

        try {
            await authApi.resetPassword({
                access_token: resetToken.trim(),
                new_password: password,
            });
            setPassword('');
            setConfirmPassword('');
            setResetToken('');
            setMode('login');
            setStatus({ type: 'success', text: 'Password updated. Sign in with your new password.' });
        } catch (apiErr) {
            setStatus({
                type: 'error',
                text: apiErr.message || 'Password reset requires Supabase and an internet connection.',
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <AmbientBackground />

            <div className="auth-shell">
                <div className="auth-card">
                    <div className="auth-header">
                        <div className="brand-badge" style={{ width: '56px', height: '56px' }}>
                            <img src={logo} alt={shopName} />
                        </div>
                        <h2>{shopName}</h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                            {mode === 'login' && 'Sign in to manage your shop'}
                            {mode === 'register' && 'Create a staff/owner account'}
                            {mode === 'confirm' && 'Confirm your email address'}
                            {mode === 'forgot' && 'Request a password reset'}
                            {mode === 'reset' && 'Set a new password'}
                        </p>
                    </div>

                    <div className="auth-tabs">
                        <button
                            type="button"
                            className={`auth-tab-btn ${mode === 'login' || mode === 'register' ? 'active' : ''}`}
                            onClick={() => switchMode('login')}
                        >
                            Sign In
                        </button>
                        <button
                            type="button"
                            className={`auth-tab-btn ${mode === 'confirm' ? 'active' : ''}`}
                            onClick={() => switchMode('confirm')}
                        >
                            Verify Email
                        </button>
                        <button
                            type="button"
                            className={`auth-tab-btn ${mode === 'forgot' || mode === 'reset' ? 'active' : ''}`}
                            onClick={() => switchMode('forgot')}
                        >
                            Reset Pass
                        </button>
                    </div>

                    {status && <div className={`auth-alert ${status.type}`}>{status.text}</div>}

                    {mode === 'login' && (
                        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div className="auth-field">
                                <label className="auth-label">Email Address</label>
                                <input
                                    type="email"
                                    className="auth-input"
                                    required
                                    placeholder="admin@dukaglass.co.ke"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            <div className="auth-field">
                                <label className="auth-label">Password</label>
                                <input
                                    type="password"
                                    className="auth-input"
                                    required
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <button type="button" className="auth-link-btn" onClick={() => switchMode('forgot')}>
                                    Forgot password?
                                </button>
                                <button type="button" className="auth-link-btn" onClick={() => switchMode('register')}>
                                    Create account
                                </button>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="checkout-btn"
                                style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '4px' }}
                            >
                                <LogIn size={17} />
                                <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                            </button>
                        </form>
                    )}

                    {mode === 'register' && (
                        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div className="auth-field">
                                <label className="auth-label">Full Name</label>
                                <input
                                    type="text"
                                    className="auth-input"
                                    required
                                    placeholder="Lawrence Ouma"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>

                            <div className="auth-field">
                                <label className="auth-label">Email Address</label>
                                <input
                                    type="email"
                                    className="auth-input"
                                    required
                                    placeholder="lawrence@dukaglass.co.ke"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            <div className="auth-field">
                                <label className="auth-label">Password</label>
                                <input
                                    type="password"
                                    className="auth-input"
                                    required
                                    placeholder="Minimum 6 characters"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>

                            <button type="submit" disabled={submitting} className="checkout-btn" style={{ marginTop: '4px' }}>
                                {submitting ? 'Registering...' : 'Register & Send Code'}
                            </button>
                        </form>
                    )}

                    {mode === 'confirm' && (
                        <form onSubmit={handleConfirmSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div className="auth-field">
                                <label className="auth-label">Email Address</label>
                                <input
                                    type="email"
                                    className="auth-input"
                                    required
                                    placeholder="name@example.com"
                                    value={email || pendingConfirmationEmail}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            <div className="auth-field">
                                <label className="auth-label">Confirmation Code</label>
                                <input
                                    type="text"
                                    className="auth-input"
                                    required
                                    placeholder="Enter confirmation code"
                                    value={otpCode}
                                    onChange={(e) => setOtpCode(e.target.value)}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="checkout-btn"
                                style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                            >
                                <MailCheck size={17} />
                                <span>{submitting ? 'Verifying...' : 'Confirm Email'}</span>
                            </button>
                        </form>
                    )}

                    {mode === 'forgot' && (
                        <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div className="auth-field">
                                <label className="auth-label">Account Email</label>
                                <input
                                    type="email"
                                    className="auth-input"
                                    required
                                    placeholder="Enter registered email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="checkout-btn"
                                style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                            >
                                <KeyRound size={17} />
                                <span>{submitting ? 'Sending...' : 'Send Reset Link / Token'}</span>
                            </button>
                        </form>
                    )}

                    {mode === 'reset' && (
                        <form onSubmit={handleResetSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div className="auth-field">
                                <label className="auth-label">Account Email</label>
                                <input
                                    type="email"
                                    className="auth-input"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            <div className="auth-field">
                                <label className="auth-label">Recovery Token</label>
                                <input
                                    type="text"
                                    className="auth-input"
                                    required
                                    placeholder="Paste recovery token from email"
                                    value={resetToken}
                                    onChange={(e) => setResetToken(e.target.value)}
                                />
                            </div>

                            <div className="auth-field">
                                <label className="auth-label">New Password</label>
                                <input
                                    type="password"
                                    className="auth-input"
                                    required
                                    placeholder="Minimum 6 characters"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>

                            <div className="auth-field">
                                <label className="auth-label">Confirm New Password</label>
                                <input
                                    type="password"
                                    className="auth-input"
                                    required
                                    placeholder="Repeat new password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                />
                            </div>

                            <button type="submit" disabled={submitting} className="checkout-btn">
                                {submitting ? 'Updating...' : 'Save New Password'}
                            </button>
                        </form>
                    )}

                    {mode !== 'login' && (
                        <button
                            type="button"
                            className="auth-link-btn"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', margin: '0 auto' }}
                            onClick={() => switchMode('login')}
                        >
                            <ArrowLeft size={14} />
                            <span>Back to Sign In</span>
                        </button>
                    )}
                </div>
            </div>
        </>
    );
}