import { useEffect, useRef, useState } from 'react';

const EMPTY_FORM = {
    sku: '',
    barcode: '',
    name: '',
    category: 'General',
    unit: 'pcs',
    allowDecimal: false,
    cost: '',
    price: '',
    stock: '1',
    minStock: '5',
};

export default function AddProductModal({
    isOpen,
    initialSku = '',
    currency = 'KES',
    onClose,
    onSave,
}) {
    const [form, setForm] = useState(EMPTY_FORM);
    const nameInputRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;
        const code = String(initialSku || '').trim();
        setForm({
            ...EMPTY_FORM,
            sku: code,
            barcode: code,
        });

        const timer = setTimeout(() => {
            if (code && nameInputRef.current) {
                nameInputRef.current.focus();
            }
        }, 80);

        return () => clearTimeout(timer);
    }, [isOpen, initialSku]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        const cleanSku = String(form.sku || form.barcode || `SKU-${Date.now()}`).trim();
        const cleanBarcode = String(form.barcode || cleanSku).trim();
        const cleanName = form.name.trim();
        if (!cleanName) return;

        const unitLower = String(form.unit || 'pcs').trim().toLowerCase();
        const allowDecimal = Boolean(form.allowDecimal) || ['kg', 'g', 'l'].includes(unitLower);

        onSave({
            id: Date.now(),
            sku: cleanSku,
            barcode: cleanBarcode,
            name: cleanName,
            category: form.category.trim() || 'General',
            unit: form.unit.trim() || 'pcs',
            allowDecimal,
            cost: Number(form.cost || 0),
            price: Number(form.price || 0),
            stock: Number(form.stock || 0),
            minStock: Number(form.minStock || 5),
        });
    };

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="scanner-header">
                    <h3>Add Product to Inventory</h3>
                    <button type="button" className="qty-btn" onClick={onClose}>
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        Barcode / QR Code
                    </label>
                    <input
                        type="text"
                        className="scanner-code-input"
                        placeholder="Auto-filled on scan or enter manually"
                        value={form.barcode}
                        onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => ({ ...prev, barcode: val, sku: val }));
                        }}
                    />

                    <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        Product Name
                    </label>
                    <input
                        ref={nameInputRef}
                        type="text"
                        className="scanner-code-input"
                        required
                        placeholder="e.g. Sugar (1kg) or HDMI Cable"
                        value={form.name}
                        onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    />

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <div>
                            <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                Category
                            </label>
                            <input
                                type="text"
                                className="scanner-code-input"
                                style={{ width: '100%', marginTop: '4px' }}
                                value={form.category}
                                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                            />
                        </div>

                        <div>
                            <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                Unit
                            </label>
                            <select
                                className="scanner-code-input"
                                style={{ width: '100%', marginTop: '4px' }}
                                value={form.unit}
                                onChange={(e) => setForm((prev) => ({ ...prev, unit: e.target.value }))}
                            >
                                <option value="pcs">pcs</option>
                                <option value="kg">kg</option>
                                <option value="g">g</option>
                                <option value="l">l</option>
                                <option value="pack">pack</option>
                            </select>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <div>
                            <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                Cost ({currency})
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                className="scanner-code-input"
                                style={{ width: '100%', marginTop: '4px' }}
                                value={form.cost}
                                onChange={(e) => setForm((prev) => ({ ...prev, cost: e.target.value }))}
                            />
                        </div>

                        <div>
                            <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                Price ({currency})
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                required
                                className="scanner-code-input"
                                style={{ width: '100%', marginTop: '4px' }}
                                value={form.price}
                                onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                            />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <div>
                            <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                Opening Stock
                            </label>
                            <input
                                type="number"
                                step="0.001"
                                min="0"
                                required
                                className="scanner-code-input"
                                style={{ width: '100%', marginTop: '4px' }}
                                value={form.stock}
                                onChange={(e) => setForm((prev) => ({ ...prev, stock: e.target.value }))}
                            />
                        </div>

                        <div>
                            <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                Low Stock Alert
                            </label>
                            <input
                                type="number"
                                step="0.001"
                                min="0"
                                className="scanner-code-input"
                                style={{ width: '100%', marginTop: '4px' }}
                                value={form.minStock}
                                onChange={(e) => setForm((prev) => ({ ...prev, minStock: e.target.value }))}
                            />
                        </div>
                    </div>

                    <button type="submit" className="checkout-btn" style={{ marginTop: '6px' }}>
                        Save to Inventory
                    </button>
                </form>
            </div>
        </div>
    );
}