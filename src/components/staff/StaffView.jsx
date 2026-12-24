import { useState } from 'react';
import { Shield, Clock, UserPlus, KeyRound } from 'lucide-react';
import { DEFAULT_ADMIN_PIN } from '../../utils/pinUtils';

export default function StaffView({
    staffAccounts,
    permissions,
    shiftLogs,
    currentStaff,
    currency,
    onAddStaff,
    onSetStaffPin,
    onTogglePermission,
    onOpenShift,
    onCloseShift,
}) {
    const [name, setName] = useState('');
    const [role, setRole] = useState('Cashier');
    const [pin, setPin] = useState('');
    const [editingPinFor, setEditingPinFor] = useState(null);
    const [newPin, setNewPin] = useState('');
    const [openingCash, setOpeningCash] = useState('2000');
    const [closingCash, setClosingCash] = useState('');

    const activeShift = shiftLogs.find((s) => s.status === 'Open');

    const handleAdd = (e) => {
        e.preventDefault();
        if (!name.trim() || pin.length < 4) return;
        onAddStaff({ id: Date.now(), name: name.trim(), role, pin });
        setName('');
        setPin('');
    };

    return (
        <main style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="glass-panel" style={{ padding: '20px 24px' }}>
                <h2>Staff, Role Permissions & Shift Logs</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    Manage PIN accounts, cashier capabilities, and cash drawer shifts
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                {/* Staff & Add Account */}
                <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <h3>Staff Accounts</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Staff can switch accounts from the sidebar using their PIN. Admin default PIN: <strong>{DEFAULT_ADMIN_PIN}</strong> (change below).
                    </p>
                    {staffAccounts.map((s) => (
                        <div key={s.id} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div className="cart-item">
                                <div>
                                    <strong>{s.name}</strong>
                                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                        {s.pinHash ? 'PIN: •••• (set)' : 'PIN not set yet'}
                                    </p>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span className="product-tag">{s.role}</span>
                                    <button
                                        type="button"
                                        className="icon-pill-btn"
                                        title="Set or change staff PIN"
                                        onClick={() => {
                                            setEditingPinFor(editingPinFor === s.id ? null : s.id);
                                            setNewPin('');
                                        }}
                                    >
                                        <KeyRound size={13} /> PIN
                                    </button>
                                </div>
                            </div>
                            {editingPinFor === s.id && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        if (newPin.length < 4) return;
                                        onSetStaffPin?.(s.id, newPin);
                                        setEditingPinFor(null);
                                        setNewPin('');
                                    }}
                                    style={{ display: 'flex', gap: '8px', paddingLeft: '10px' }}
                                >
                                    <input
                                        type="password"
                                        inputMode="numeric"
                                        maxLength={8}
                                        required
                                        placeholder="New 4–8 digit PIN"
                                        value={newPin}
                                        onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                                        style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', flex: 1 }}
                                    />
                                    <button type="submit" className="checkout-btn" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.82rem' }}>
                                        Save PIN
                                    </button>
                                </form>
                            )}
                        </div>
                    ))}

                    <form onSubmit={handleAdd} style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 80px auto', gap: '8px', marginTop: '8px' }}>
                        <input
                            type="text"
                            required
                            placeholder="Staff name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                        />
                        <select
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                        >
                            <option value="Cashier">Cashier</option>
                            <option value="Admin">Admin</option>
                        </select>
                        <input
                            type="text"
                            maxLength={4}
                            required
                            placeholder="PIN"
                            value={pin}
                            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                            style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                        />
                        <button type="submit" className="checkout-btn" style={{ padding: '8px 12px', fontSize: '0.82rem' }}>
                            <UserPlus size={15} />
                        </button>
                    </form>
                </div>

                {/* Cashier Role Permissions */}
                <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Shield size={18} /> Cashier Role Permissions
                    </h3>
                    {[
                        { key: 'canApplyDiscounts', label: 'Allow applying discounts in POS' },
                        { key: 'canRefundSales', label: 'Allow processing sales refunds' },
                        { key: 'canViewReports', label: 'Allow viewing financial reports' },
                    ].map((perm) => (
                        <label key={perm.key} className="cart-item" style={{ cursor: 'pointer' }}>
                            <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{perm.label}</span>
                            <input
                                type="checkbox"
                                checked={Boolean(permissions[perm.key])}
                                onChange={() => onTogglePermission(perm.key)}
                            />
                        </label>
                    ))}
                </div>
            </div>

            {/* Shift Drawer Logs */}
            <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={18} /> Shift Cash Drawer Logs
                </h3>

                {!activeShift ? (
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input
                            type="number"
                            placeholder={`Opening Float (${currency})`}
                            value={openingCash}
                            onChange={(e) => setOpeningCash(e.target.value)}
                            style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', width: '180px' }}
                        />
                        <button
                            type="button"
                            className="checkout-btn"
                            style={{ width: 'auto', padding: '9px 18px', fontSize: '0.88rem' }}
                            onClick={() => onOpenShift(currentStaff.name, Number(openingCash) || 0)}
                        >
                            Open Shift for {currentStaff.name}
                        </button>
                    </div>
                ) : (
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                            Active Shift ({activeShift.staffName}) • Opened with {currency} {activeShift.openingCash.toLocaleString()}
                        </span>
                        <input
                            type="number"
                            placeholder={`Closing Cash (${currency})`}
                            value={closingCash}
                            onChange={(e) => setClosingCash(e.target.value)}
                            style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', width: '180px' }}
                        />
                        <button
                            type="button"
                            className="icon-pill-btn"
                            style={{ padding: '9px 16px' }}
                            onClick={() => {
                                onCloseShift(activeShift.id, Number(closingCash) || 0);
                                setClosingCash('');
                            }}
                        >
                            Close Shift
                        </button>
                    </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {shiftLogs.map((log) => (
                        <div key={log.id} className="cart-item">
                            <div>
                                <strong>{log.staffName}</strong> • <span className="product-tag">{log.status}</span>
                                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                                    Opened: {log.openedAt} {log.closedAt ? `• Closed: ${log.closedAt}` : ''}
                                </p>
                            </div>
                            <div style={{ textAlign: 'right', fontSize: '0.84rem' }}>
                                <div>Open: {currency} {log.openingCash.toLocaleString()}</div>
                                {log.closingCash !== null && (
                                    <strong>Close: {currency} {log.closingCash.toLocaleString()}</strong>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}