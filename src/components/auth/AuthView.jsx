import { useState } from 'react';
import { Store, MailCheck, KeyRound, LogIn, ArrowLeft } from 'lucide-react';
import AmbientBackground from '../layout/AmbientBackground';
import './AuthView.css';

export default function AuthView({
    shopName = 'DukaGlass',
    users = [],
    pendingConfirmationEmail = '',
    onLoginSuccess,
    onRegisterAccount,
    onConfirmEmail,
    onRequestPasswordReset,
    onResetPassword,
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

    const switchMode = (nextMode) => {
        setMode(nextMode);
        setStatus(null);
    };

    const handleLogin = (e) => {
        e.preventDefault();
        const matched = users.find(
            (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
        );

        if (!matched) {
            setStatus({ type: 'error', text: 'Invalid email or password.' });
            return;
        }

        if (!matched.emailConfirmed) {
            setEmail(matched.email);
            setMode('confirm');
            setStatus({
                type: 'info',
                text: 'Please confirm your email address before signing in.',
            });
            return;
        }

        setStatus(null);
        onLoginSuccess(matched);
    };

    const handleRegister = (e) => {
        e.preventDefault();
        if (!name.trim() || !email.trim() || password.length < 6) {
            setStatus({ type: 'error', text: 'Enter name, valid email, and password (min 6 chars).' });
            return;
        }

        const exists = users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
        if (exists) {
            setStatus({ type: 'error', text: 'An account with this email already exists.' });
            return;
        }

        const created = onRegisterAccount({
            id: Date.now(),
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
            role: 'Admin',
            emailConfirmed: false,
            confirmationCode: '482910',
        });

        setEmail(created.email);
        setMode('confirm');
        setStatus({
            type: 'info',
            text: `Confirmation code sent to ${created.email}. (Demo code: 482910)`,
        });
    };

    const handleConfirmSubmit = (e) => {
        e.preventDefault();
        const targetEmail = (email || pendingConfirmationEmail).trim().toLowerCase();
        const ok = onConfirmEmail(targetEmail, otpCode.trim());
        if (!ok) {
            setStatus({ type: 'error', text: 'Invalid confirmation code. Use 482910 for demo.' });
            return;
        }
        setOtpCode('');
        setMode('login');
        setStatus({ type: 'success', text: 'Email confirmed. You can now sign in.' });
    };

    const handleForgotSubmit = (e) => {
        e.preventDefault();
        const cleanEmail = email.trim().toLowerCase();
        const token = onRequestPasswordReset(cleanEmail);
        setResetToken(token);
        setMode('reset');
        setStatus({
            type: 'info',
            text: `Reset instructions issued for ${cleanEmail}. (Demo token: ${token})`,
        });
    };

    const handleResetSubmit = (e) => {
        e.preventDefault();
        if (password.length < 6) {
            setStatus({ type: 'error', text: 'New password must be at least 6 characters.' });
            return;
        }
        if (password !== confirmPassword) {
            setStatus({ type: 'error', text: 'Passwords do not match.' });
            return;
        }

        const ok = onResetPassword(email.trim().toLowerCase(), resetToken.trim(), password);
        if (!ok) {
            setStatus({ type: 'error', text: 'Invalid email or reset token.' });
            return;
        }

        setPassword('');
        setConfirmPassword('');
        setResetToken('');
        setMode('login');
        setStatus({ type: 'success', text: 'Password updated. Sign in with your new password.' });
    };

    return (
        <>
            <AmbientBackground />

            <div className="auth-shell">
                <div className="auth-card">
                    <div className="auth-header">
                        <div className="brand-badge" style={{ width: '46px', height: '46px' }}>
                            <Store size={22} />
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
                                className="checkout-btn"
                                style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '4px' }}
                            >
                                <LogIn size={17} />
                                <span>Sign In</span>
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

                            <button type="submit" className="checkout-btn" style={{ marginTop: '4px' }}>
                                Register & Send Code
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
                                    placeholder="Enter 6-digit code (e.g. 482910)"
                                    value={otpCode}
                                    onChange={(e) => setOtpCode(e.target.value)}
                                />
                            </div>

                            <button
                                type="submit"
                                className="checkout-btn"
                                style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                            >
                                <MailCheck size={17} />
                                <span>Confirm Email</span>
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
                                className="checkout-btn"
                                style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                            >
                                <KeyRound size={17} />
                                <span>Send Reset Token</span>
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
                                <label className="auth-label">Reset Token</label>
                                <input
                                    type="text"
                                    className="auth-input"
                                    required
                                    placeholder="Paste reset token"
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

                            <button type="submit" className="checkout-btn">
                                Save New Password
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