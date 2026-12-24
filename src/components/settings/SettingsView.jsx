import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Plus, Trash2, Pencil, Landmark } from 'lucide-react';
import { DEFAULT_PAYMENT_OPTIONS } from '../../data/initialData';

const EMPTY_OPTION = {
    id: '',
    label: '',
    kind: 'bank',
    enabled: true,
    bankName: '',
    accountName: '',
    accountNumber: '',
    branch: '',
    tillNumber: '',
    instructions: 'Paste the payment confirmation SMS to auto-fill transaction details.',
};

export default function SettingsView({ settings, onSaveSettings }) {
    const [draft, setDraft] = useState(settings);
    const [saved, setSaved] = useState(false);
    const [editingOption, setEditingOption] = useState(null);

    useEffect(() => {
        setDraft(settings);
    }, [settings]);

    const options = Array.isArray(draft.paymentOptions) ? draft.paymentOptions : DEFAULT_PAYMENT_OPTIONS;

    const updateOption = (id, changes) => {
        setDraft((prev) => ({
            ...prev,
            paymentOptions: (Array.isArray(prev.paymentOptions) ? prev.paymentOptions : DEFAULT_PAYMENT_OPTIONS)
                .map((opt) => (String(opt.id) === String(id) ? { ...opt, ...changes } : opt)),
        }));
        if (editingOption && String(editingOption.id) === String(id)) {
            setEditingOption((prev) => ({ ...prev, ...changes }));
        }
    };

    const addOption = () => {
        const next = { ...EMPTY_OPTION, id: `pay-${Date.now()}` };
        setDraft((prev) => ({
            ...prev,
            paymentOptions: [...(Array.isArray(prev.paymentOptions) ? prev.paymentOptions : DEFAULT_PAYMENT_OPTIONS), next],
        }));
        setEditingOption(next);
    };

    const deleteOption = (id) => {
        setDraft((prev) => ({
            ...prev,
            paymentOptions: (Array.isArray(prev.paymentOptions) ? prev.paymentOptions : DEFAULT_PAYMENT_OPTIONS)
                .filter((opt) => String(opt.id) !== String(id)),
        }));
        if (editingOption && String(editingOption.id) === String(id)) setEditingOption(null);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSaveSettings({
            ...draft,
            paymentOptions: options.filter((o) => String(o.label || '').trim() !== ''),
        });
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
    };

    const fields = [
        { label: 'Shop / Business Name', key: 'shopName', type: 'text' },
        { label: 'Store Address / Location', key: 'location', type: 'text' },
        { label: 'Tax / KRA PIN', key: 'kraPin', type: 'text' },
        { label: 'Currency Symbol', key: 'currency', type: 'text' },
        { label: 'VAT / Tax Rate (%)', key: 'vatRate', type: 'number' },
        { label: 'Receipt Footer Note', key: 'receiptFooter', type: 'text' },
    ];

    return (
        <main className="glass-panel" style={{ padding: '28px', maxWidth: '920px' }}>
            <h2>Shop, Receipt &amp; Payment Settings</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
                Changes apply immediately to POS tax calculations, payment methods, and printed receipts.
            </p>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    {fields.map((field) => (
                        <div key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            <label style={{ fontSize: '0.84rem', fontWeight: 700 }}>{field.label}</label>
                            <input
                                type={field.type}
                                value={draft[field.key] ?? ''}
                                onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })}
                                style={{
                                    padding: '11px 14px',
                                    borderRadius: '12px',
                                    border: '1px solid var(--glass-border)',
                                    background: 'rgba(255,255,255,0.82)',
                                    fontSize: '0.92rem',
                                    outline: 'none',
                                }}
                            />
                        </div>
                    ))}
                </div>

                <section className="settings-payment-section">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <div>
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <CreditCard size={18} /> Payment Options &amp; Linked Bank Accounts
                            </h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '4px' }}>
                                Enable the payment channels your shop accepts. Bank / till details are automatically picked on POS and printed on each receipt.
                            </p>
                        </div>
                        <button type="button" className="secondary-btn" style={{ padding: '8px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }} onClick={addOption}>
                            <Plus size={15} /> Add Payment Option
                        </button>
                    </div>

                    <div className="settings-payment-list">
                        {options.map((opt) => (
                            <div key={opt.id} className={`settings-payment-row ${editingOption?.id === opt.id ? 'editing' : ''}`}>
                                <label className="settings-toggle" title="Enable / disable in POS">
                                    <input
                                        type="checkbox"
                                        checked={opt.enabled !== false}
                                        onChange={(e) => updateOption(opt.id, { enabled: e.target.checked })}
                                    />
                                    <span />
                                </label>
                                <div style={{ flex: 1 }}>
                                    <strong>{opt.label || 'Untitled payment option'}</strong>
                                    <div className="stock-badge" style={{ marginTop: '2px' }}>
                                        {[opt.bankName, opt.accountNumber ? `A/C ${opt.accountNumber}` : '', opt.tillNumber ? `Till ${opt.tillNumber}` : ''].filter(Boolean).join(' • ') || (opt.kind === 'cash' ? 'Auto-calculates change' : opt.kind || 'bank')}
                                    </div>
                                </div>
                                <span className="product-tag">{opt.kind}</span>
                                <button type="button" className="icon-pill-btn" onClick={() => setEditingOption(editingOption?.id === opt.id ? null : opt)} title="Edit details">
                                    <Pencil size={14} />
                                </button>
                                <button type="button" className="icon-pill-btn" style={{ color: 'var(--danger)' }} onClick={() => deleteOption(opt.id)} title="Delete payment option">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ))}
                    </div>

                    {editingOption && (
                        <div className="settings-payment-editor">
                            <div className="linked-bank-title">
                                <Landmark size={15} />
                                <span>Edit: {editingOption.label || 'New Payment Option'}</span>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '10px' }}>
                                {[
                                    ['label', 'Payment Option Name (shown in POS)', 'e.g. Equity Bank, M-Pesa, Cash'],
                                    ['bankName', 'Bank / Provider', 'e.g. Equity Bank'],
                                    ['accountName', 'Account Name', 'e.g. Doclawtech Enterprises'],
                                    ['accountNumber', 'Account Number', 'e.g. 1234567890'],
                                    ['branch', 'Branch', 'e.g. Gatundu'],
                                    ['tillNumber', 'Till / Paybill Number', 'e.g. 123456'],
                                ].map(([key, label, placeholder]) => (
                                    <div key={key}>
                                        <label>{label}</label>
                                        <input
                                            type="text"
                                            placeholder={placeholder}
                                            value={editingOption[key] ?? ''}
                                            onChange={(e) => updateOption(editingOption.id, { [key]: e.target.value })}
                                        />
                                    </div>
                                ))}
                                <div>
                                    <label>Option Type</label>
                                    <select
                                        value={editingOption.kind || 'bank'}
                                        onChange={(e) => updateOption(editingOption.id, { kind: e.target.value })}
                                    >
                                        <option value="bank">Bank Transfer</option>
                                        <option value="mobile">Mobile Money</option>
                                        <option value="card">Card</option>
                                        <option value="cash">Cash (auto change)</option>
                                    </select>
                                </div>
                                <div>
                                    <label>Cashier Instructions</label>
                                    <input
                                        type="text"
                                        placeholder="Shown during checkout"
                                        value={editingOption.instructions ?? ''}
                                        onChange={(e) => updateOption(editingOption.id, { instructions: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </section>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '4px' }}>
                    <button type="submit" className="checkout-btn" style={{ width: 'auto', padding: '12px 24px' }}>
                        Save Preferences
                    </button>
                    {saved && (
                        <span
                            style={{
                                color: 'var(--success)',
                                fontWeight: 700,
                                fontSize: '0.9rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                            }}
                        >
                            <CheckCircle2 size={18} /> Settings updated!
                        </span>
                    )}
                </div>
            </form>
        </main>
    );
}
