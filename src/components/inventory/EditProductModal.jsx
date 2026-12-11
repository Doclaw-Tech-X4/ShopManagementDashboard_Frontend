import { useEffect, useState } from 'react';
import { PackageCheck, X } from 'lucide-react';

export default function EditProductModal({
    product,
    currency = 'KES',
    onClose,
    onSaveProduct,
}) {
    const [form, setForm] = useState(null);
    const [restockAdd, setRestockAdd] = useState('0');

    useEffect(() => {
        if (!product) {
            setForm(null);
            return;
        }
        setForm({
            sku: product.sku || product.barcode || '',
            barcode: product.barcode || product.sku || '',
            name: product.name || '',
            category: product.category || 'General',
            unit: product.unit || 'pcs',
            allowDecimal: Boolean(product.allowDecimal),
            cost: String(product.cost ?? 0),
            price: String(product.price ?? 0),
            stock: String(product.stock ?? 0),
            minStock: String(product.minStock ?? 5),
        });
        setRestockAdd('0');
    }, [product]);

    if (!product || !form) return null;

    const currentStock = Number(form.stock || 0);
    const incomingRestock = Math.max(0, Number(restockAdd || 0));
    const resultingStock = Number((currentStock + incomingRestock).toFixed(3));

    const handleSubmit = (e) => {
        e.preventDefault();
        const cleanName = form.name.trim();
        if (!cleanName) return;

        const cleanBarcode = String(form.barcode || form.sku || product.sku || `SKU-${product.id}`).trim();
        const cleanSku = String(form.sku || cleanBarcode).trim();
        const unitLower = String(form.unit || 'pcs').trim().toLowerCase();
        const allowDecimal = Boolean(form.allowDecimal) || ['kg', 'g', 'l'].includes(unitLower);

        onSaveProduct({
            ...product,
            sku: cleanSku,
            barcode: cleanBarcode,
            name: cleanName,
            category: form.category.trim() || 'General',
            unit: form.unit.trim() || 'pcs',
            allowDecimal,
            cost: Number(form.cost || 0),
            price: Number(form.price || 0),
            stock: resultingStock,
            minStock: Number(form.minStock || 5),
        });
    };

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="scanner-header">
                    <div>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Edit & Restock Product</h3>
                        <p className="stock-badge">Update pricing, barcode, or add incoming stock</p>
                    </div>
                    <button type="button" className="qty-btn" onClick={onClose} aria-label="Close modal">
                        <X size={16} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        Barcode / QR Code
                    </label>
                    <input
                        type="text"
                        className="scanner-code-input"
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
                        type="text"
                        className="scanner-code-input"
                        required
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
                                Cost Price ({currency})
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
                                Selling Price ({currency})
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
                                Current Stock ({form.unit})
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
                            <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                                + Quick Restock ({form.unit})
                            </label>
                            <input
                                type="number"
                                step="0.001"
                                min="0"
                                className="scanner-code-input"
                                style={{ width: '100%', marginTop: '4px', borderColor: 'var(--primary)' }}
                                value={restockAdd}
                                onChange={(e) => setRestockAdd(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                            Low Stock Alert Level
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

                    {incomingRestock > 0 && (
                        <div className="scanner-status-banner success">
                            New stock after saving: <strong>{resultingStock} {form.unit}</strong>
                        </div>
                    )}

                    <button
                        type="submit"
                        className="checkout-btn"
                        style={{
                            marginTop: '6px',
                            display: 'inline-flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            gap: '8px',
                        }}
                    >
                        <PackageCheck size={17} />
                        <span>Save Changes</span>
                    </button>
                </form>
            </div>
        </div>
    );
}