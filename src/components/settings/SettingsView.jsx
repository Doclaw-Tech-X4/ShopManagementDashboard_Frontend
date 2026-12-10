import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function SettingsView({ settings, onSaveSettings }) {
    const [draft, setDraft] = useState(settings);
    const [saved, setSaved] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        onSaveSettings(draft);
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
        <main className="glass-panel" style={{ padding: '28px', maxWidth: '680px' }}>
            <h2>Shop & Receipt Settings</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
                Changes apply immediately to POS tax calculations and printed receipts.
            </p>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {fields.map((field) => (
                    <div key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <label style={{ fontSize: '0.84rem', fontWeight: 700 }}>{field.label}</label>
                        <input
                            type={field.type}
                            value={draft[field.key]}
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

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '8px' }}>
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