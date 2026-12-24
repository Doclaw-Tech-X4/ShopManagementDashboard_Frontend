import { useEffect, useRef, useState } from 'react';
import { KeyRound, ShieldCheck, X } from 'lucide-react';
import { DEFAULT_ADMIN_PIN, hasPin, verifyPin } from '../../utils/pinUtils';
import './StaffPinModal.css';

export default function StaffPinModal({
    isOpen,
    staffAccounts = [],
    currentStaff,
    onClose,
    onSwitchStaff,
}) {
    const [selectedId, setSelectedId] = useState(null);
    const [pin, setPin] = useState('');
    const [error, setError] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [failedAttempts, setFailedAttempts] = useState(0);
    const pinInputRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;
        const currentIsAdmin = String(currentStaff?.role || '').toLowerCase() === 'admin';
        // When a cashier is active, offer Admin first so switching back is one tap.
        const firstOther = currentIsAdmin
            ? (staffAccounts.find((s) => String(s.id) !== String(currentStaff?.id) && String(s.role || '').toLowerCase() !== 'admin')
                || staffAccounts.find((s) => String(s.id) !== String(currentStaff?.id))
                || staffAccounts[0])
            : (staffAccounts.find((s) => String(s.role || '').toLowerCase() === 'admin')
                || staffAccounts.find((s) => String(s.id) !== String(currentStaff?.id))
                || staffAccounts[0]);
        setSelectedId(firstOther?.id ?? null);
        setPin('');
        setError('');
        setFailedAttempts(0);
        window.setTimeout(() => pinInputRef.current?.focus(), 80);
    }, [isOpen, staffAccounts, currentStaff?.id, currentStaff?.role]);

    if (!isOpen) return null;

    const selectedStaff = staffAccounts.find((s) => String(s.id) === String(selectedId)) || null;
    const selectedIsAdmin = String(selectedStaff?.role || '').toLowerCase() === 'admin';
    const usesDefaultPin = selectedIsAdmin && !selectedStaff?.pinHash;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedStaff) {
            setError('Choose a staff account first.');
            return;
        }
        if (String(selectedStaff.id) === String(currentStaff?.id)) {
            setError('Already signed in as this staff member.');
            return;
        }
        if (failedAttempts >= 5) {
            setError('Too many incorrect PIN attempts. Close and reopen this dialog to try again.');
            return;
        }
        setVerifying(true);
        const valid = await verifyPin(pin, selectedStaff.pinHash, selectedIsAdmin);
        setVerifying(false);
        if (!valid) {
            setFailedAttempts((n) => n + 1);
            setError(`Incorrect ${selectedIsAdmin ? 'admin ' : ''}PIN. Please try again.`);
            setPin('');
            pinInputRef.current?.focus();
            return;
        }
        onSwitchStaff(selectedStaff);
        onClose();
    };

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="staff-pin-card" onClick={(e) => e.stopPropagation()}>
                <div className="scanner-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="staff-pin-icon"><KeyRound size={18} /></div>
                        <div>
                            <h3 style={{ fontSize: '1.05rem' }}>Switch Staff</h3>
                            <p className="stock-badge">Sign in as another cashier without leaving admin</p>
                        </div>
                    </div>
                    <button type="button" className="qty-btn" onClick={onClose} aria-label="Close">
                        <X size={15} />
                    </button>
                </div>

                <div className="staff-pin-section-label">Select staff account</div>
                <div className="staff-pin-list">
                    {staffAccounts.map((staff) => {
                        const isSelected = String(staff.id) === String(selectedId);
                        const isCurrent = String(staff.id) === String(currentStaff?.id);
                        const admin = String(staff.role || '').toLowerCase() === 'admin';
                        const pinReady = hasPin(staff, admin);
                        return (
                            <button
                                key={staff.id}
                                type="button"
                                className={`staff-pin-option ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                    setSelectedId(staff.id);
                                    setPin('');
                                    setError('');
                                    window.setTimeout(() => pinInputRef.current?.focus(), 30);
                                }}
                            >
                                <span className="staff-pin-avatar">
                                    {String(staff.name || 'S').trim().charAt(0).toUpperCase()}
                                </span>
                                <span style={{ flex: 1, textAlign: 'left' }}>
                                    <strong style={{ display: 'block', fontSize: '0.88rem' }}>{staff.name}</strong>
                                    <span className="stock-badge">
                                        {staff.role}{isCurrent ? ' • Active' : ''}{!pinReady ? ' • PIN not set' : ''}
                                    </span>
                                </span>
                                {isSelected && <ShieldCheck size={17} color="var(--primary)" />}
                            </button>
                        );
                    })}
                    {staffAccounts.length === 0 && (
                        <p className="stock-badge" style={{ textAlign: 'center' }}>
                            No staff accounts found. Add staff under Staff &amp; Shifts.
                        </p>
                    )}
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <label className="staff-pin-section-label" htmlFor="staff-pin-input">
                        Enter {selectedIsAdmin ? 'Admin ' : ''}{selectedStaff?.name || 'staff'} PIN
                    </label>
                    <input
                        id="staff-pin-input"
                        ref={pinInputRef}
                        type="password"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={8}
                        placeholder="••••"
                        className="staff-pin-input"
                        value={pin}
                        disabled={verifying || failedAttempts >= 5}
                        onChange={(e) => {
                            setPin(e.target.value.replace(/\D/g, ''));
                            setError('');
                        }}
                    />
                    {usesDefaultPin && (
                        <div className="staff-pin-hint">
                            Default admin PIN is <strong>{DEFAULT_ADMIN_PIN}</strong>. Set a personal PIN in Staff &amp; Shifts.
                        </div>
                    )}
                    {selectedIsAdmin && !usesDefaultPin && (
                        <div className="staff-pin-hint">
                            Admin PIN required to return to full admin access.
                        </div>
                    )}
                    {error && <div className="staff-pin-error">{error}</div>}
                    <button type="submit" className="checkout-btn" disabled={!selectedStaff || pin.length < 4 || verifying || failedAttempts >= 5}>
                        {verifying ? 'Verifying...' : selectedIsAdmin ? 'Switch Back to Admin' : `Switch to ${selectedStaff?.name?.split(' ')[0] || 'Staff'}`}
                    </button>
                </form>
            </div>
        </div>
    );
}
