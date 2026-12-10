import { useState } from 'react';
import { Truck, Calendar, CheckSquare, Plus } from 'lucide-react';

export default function SuppliersView({
    suppliers,
    purchaseOrders,
    batches,
    products,
    currency,
    onCreatePO,
    onReceivePO,
    onAddSupplier,
}) {
    const [supplierForm, setSupplierForm] = useState({ name: '', contact: '', category: 'Electronics' });
    const [poForm, setPoForm] = useState({
        supplierId: suppliers[0]?.id || '',
        productId: products[0]?.id || '',
        qty: '10',
        unitCost: '',
        batchCode: '',
        expiryDate: '',
    });

    const handleSupplierSubmit = (e) => {
        e.preventDefault();
        if (!supplierForm.name.trim()) return;
        onAddSupplier({
            id: Date.now(),
            name: supplierForm.name.trim(),
            contact: supplierForm.contact.trim() || 'N/A',
            category: supplierForm.category,
        });
        setSupplierForm({ name: '', contact: '', category: 'Electronics' });
    };

    const handlePOSubmit = (e) => {
        e.preventDefault();
        const product = products.find((p) => String(p.id) === String(poForm.productId));
        const supplier = suppliers.find((s) => String(s.id) === String(poForm.supplierId));
        if (!product || !supplier) return;

        onCreatePO({
            id: `PO-${Date.now().toString().slice(-4)}`,
            supplierId: supplier.id,
            supplierName: supplier.name,
            productId: product.id,
            productName: product.name,
            qty: Number(poForm.qty) || 1,
            unitCost: Number(poForm.unitCost) || product.cost,
            batchCode: poForm.batchCode || `B-${Date.now().toString().slice(-4)}`,
            expiryDate: poForm.expiryDate || 'N/A',
            status: 'Pending',
            createdAt: new Date().toLocaleDateString(),
        });
        setPoForm((prev) => ({ ...prev, batchCode: '', expiryDate: '', unitCost: '' }));
    };

    return (
        <main style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="glass-panel" style={{ padding: '20px 24px' }}>
                <h2>Suppliers, Purchase Orders & Batches</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    Track vendors, receive purchase orders into stock, and monitor batch/expiry dates
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                {/* Create Purchase Order */}
                <form onSubmit={handlePOSubmit} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Truck size={18} /> New Purchase Order
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <select
                            value={poForm.supplierId}
                            onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
                            style={{ padding: '9px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
                        >
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                        </select>
                        <select
                            value={poForm.productId}
                            onChange={(e) => setPoForm({ ...poForm, productId: e.target.value })}
                            style={{ padding: '9px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
                        >
                            {products.map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <input
                            type="number"
                            step="any"
                            min="0.01"
                            placeholder="Quantity"
                            value={poForm.qty}
                            onChange={(e) => setPoForm({ ...poForm, qty: e.target.value })}
                            style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
                        />
                        <input
                            type="number"
                            placeholder={`Unit Cost (${currency})`}
                            value={poForm.unitCost}
                            onChange={(e) => setPoForm({ ...poForm, unitCost: e.target.value })}
                            style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <input
                            type="text"
                            placeholder="Batch Code (optional)"
                            value={poForm.batchCode}
                            onChange={(e) => setPoForm({ ...poForm, batchCode: e.target.value })}
                            style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
                        />
                        <input
                            type="date"
                            value={poForm.expiryDate}
                            onChange={(e) => setPoForm({ ...poForm, expiryDate: e.target.value })}
                            style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
                        />
                    </div>

                    <button type="submit" className="checkout-btn" style={{ padding: '10px', fontSize: '0.9rem' }}>
                        Create Purchase Order
                    </button>
                </form>

                {/* Add Supplier */}
                <form onSubmit={handleSupplierSubmit} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Plus size={18} /> Register Supplier
                    </h3>
                    <input
                        type="text"
                        required
                        placeholder="Supplier / Distributor Name"
                        value={supplierForm.name}
                        onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                        style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
                    />
                    <input
                        type="text"
                        placeholder="Phone or Email"
                        value={supplierForm.contact}
                        onChange={(e) => setSupplierForm({ ...supplierForm, contact: e.target.value })}
                        style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
                    />
                    <input
                        type="text"
                        placeholder="Supply Category"
                        value={supplierForm.category}
                        onChange={(e) => setSupplierForm({ ...supplierForm, category: e.target.value })}
                        style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
                    />
                    <button type="submit" className="icon-pill-btn" style={{ justifyContent: 'center', padding: '10px' }}>
                        Save Supplier
                    </button>
                </form>
            </div>

            {/* Purchase Orders Table */}
            <div className="glass-panel" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '12px' }}>Purchase Orders</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.8)', color: 'var(--text-muted)' }}>
                            <th style={{ padding: '10px' }}>PO #</th>
                            <th style={{ padding: '10px' }}>Supplier</th>
                            <th style={{ padding: '10px' }}>Product</th>
                            <th style={{ padding: '10px' }}>Qty</th>
                            <th style={{ padding: '10px' }}>Batch / Expiry</th>
                            <th style={{ padding: '10px' }}>Status</th>
                            <th style={{ padding: '10px' }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {purchaseOrders.map((po) => (
                            <tr key={po.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.5)' }}>
                                <td style={{ padding: '10px', fontWeight: 700 }}>{po.id}</td>
                                <td style={{ padding: '10px' }}>{po.supplierName}</td>
                                <td style={{ padding: '10px' }}>{po.productName}</td>
                                <td style={{ padding: '10px' }}>{po.qty}</td>
                                <td style={{ padding: '10px', fontSize: '0.8rem' }}>
                                    {po.batchCode} • Exp: {po.expiryDate}
                                </td>
                                <td style={{ padding: '10px' }}>
                                    <span className="product-tag">{po.status}</span>
                                </td>
                                <td style={{ padding: '10px' }}>
                                    {po.status === 'Pending' ? (
                                        <button
                                            type="button"
                                            className="resume-btn"
                                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                            onClick={() => onReceivePO(po.id)}
                                        >
                                            <CheckSquare size={14} /> Receive Stock
                                        </button>
                                    ) : (
                                        <span style={{ fontSize: '0.78rem', color: 'var(--success)', fontWeight: 600 }}>Received</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Batch & Expiry Log */}
            <div className="glass-panel" style={{ padding: '20px' }}>
                <h3 style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Calendar size={18} /> Active Stock Batches & Expiry Dates
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
                    {batches.map((b) => (
                        <div key={b.id} className="cart-item">
                            <div>
                                <strong>{b.productName}</strong>
                                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                                    Batch: {b.batchCode} • Qty: {b.qty}
                                </p>
                            </div>
                            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-main)' }}>
                                Exp: {b.expiryDate}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}