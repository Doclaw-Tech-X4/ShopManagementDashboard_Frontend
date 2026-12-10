import { useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import AmbientBackground from '../layout/AmbientBackground';

export default function LockScreen({ shopName, staffAccounts, onUnlock }) {
    const [pinInput, setPinInput] = useState('');
    const [pinError, setPinError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        const matched = staffAccounts.find((s) => s.pin === pinInput);
        if (matched) {
            setPinInput('');
            setPinError('');
            onUnlock(matched);
        } else {
            setPinError('Invalid PIN. Try 1234 (Admin) or 0000 (Cashier).');
        }
    };

    return (
        <>
            <AmbientBackground />
            <div
                style={{
                    minHeight: '100vh',
                    display: 'grid',
                    placeItems: 'center',
                    padding: '20px',
                }}
            >
                <form
                    onSubmit={handleSubmit}
                    className="glass-panel"
                    style={{
                        width: '100%',
                        maxWidth: '360px',
                        padding: '32px',
                        textAlign: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '16px',
                    }}
                >
                    <div className="brand-badge" style={{ margin: '0 auto', width: '48px', height: '48px' }}>
                        <Lock size={22} />
                    </div>
                    <div>
                        <h2>{shopName}</h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
                            Enter Staff PIN to unlock Register #01
                        </p>
                    </div>

                    <input
                        type="password"
                        maxLength={4}
                        placeholder="••••"
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value)}
                        autoFocus
                        style={{
                            textAlign: 'center',
                            fontSize: '1.6rem',
                            letterSpacing: '10px',
                            padding: '12px',
                            borderRadius: '14px',
                            border: '1px solid var(--glass-border)',
                            background: 'rgba(255,255,255,0.8)',
                            outline: 'none',
                        }}
                    />

                    {pinError && (
                        <p style={{ color: 'var(--danger)', fontSize: '0.8rem', fontWeight: 600 }}>
                            {pinError}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="checkout-btn"
                        style={{
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            gap: '8px',
                        }}
                    >
                        <Unlock size={18} /> Unlock Terminal
                    </button>

                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Demo PINs: <strong>1234</strong> (Admin) • <strong>0000</strong> (Cashier)
                    </p>
                </form>
            </div>
        </>
    );
}