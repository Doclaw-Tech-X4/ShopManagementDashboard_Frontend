import { useState } from 'react';
import { X } from 'lucide-react';

export default function AddCustomerModal({ onClose, onSave }) {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onSave({
            id: Date.now(),
            name: name.trim(),
            phone: phone.trim() || 'N/A',
            totalSpent: 0,
            visits: 0,
            points: 0,
        });
    };

    return (
        <div className="modal-backdrop">
            <form className="modal-card" onSubmit={handleSubmit}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3>Register Customer</h3>
                    <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                        <X size={18} />
                    </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Full Name</label>
                    <input
                        type="text"
                        required
                        placeholder="e.g. Jane Wanjiku"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none' }}
                    />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Phone Number</label>
                    <input
                        type="text"
                        placeholder="+254 7XX XXX XXX"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none' }}
                    />
                </div>

                <button type="submit" className="checkout-btn">
                    Save Customer
                </button>
            </form>
        </div>
    );
}